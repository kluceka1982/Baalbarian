'use strict';

/* =========================================================
   Zufall in den Wellen, Paket (d) (docs/zufalls-wellen.md §5): Arena-Objekte
   Ab Welle 3 würfelt startWave Objekte des Reichs an zufällige Stellen (g.props):
     column    – Wankende Säule (Blutruinen): zwei Tritte oder ein Erdspalter werfen sie um
     thorns    – Dornenhecke (Finsterwald): wer hineingeschleudert wird, bleibt hängen
     quicksand – Treibsand (Totenmoor): verlangsamt, Hineingetretene stecken fest
     keg       – Pulverfass (Schwarze Stollen): ein Tritt lässt es rollen, Feuer zündet es
     fissure   – Lavaspalte (Höllengemäuer): bricht regelmäßig auf
     bell      – Totenglocke (Krähenfriedhof): ein Tritt läutet sie – Gegner ringsum taumeln, ein Grabhund steigt auf
     pyre      – Scheiterhaufen (Pestdorf): brennt dauerhaft, Hineingetretene fangen Feuer, daneben brennt Fäulnis aus
     tidepool  – Gezeitentümpel (Wrackküste): löscht Brand und Asche, Hineingetretene rutschen aus, Blitze treffen jeden darin
     catapult  – Verwaistes Katapult (Feld der Gefallenen): ein Tritt löst den Wurfarm, der Brocken trifft alle am Einschlag
     ice       – Eisfläche (Frostpass): alle rutschen, Hineingetretene schlittern bis zur Wand oder zum nächsten Objekt
     bones     – Knochenhügel (Knochenwüste): ein Tritt schleudert einen Fächer aus Knochensplittern in Blickrichtung
     egg       – Drachenei (Drachenhort): ein Tritt zerschmettert es (Gold und Wut), sonst schlüpft ein Drakling
     mirror    – Runenspiegel (Sternenturm): wirft Geschosse zurück, auch die der Gegner; ein Tritt dreht ihn, zwei Hiebe zerschlagen ihn
   In der Hölle kommen zur Lavaspalte Objekte der früheren Reiche. Nie in Bosswellen.
   Stufenwerte in NG_PLUS[n].waves: props, propsHurt, propsFoes (js/config.js).
   Ein Kill durch ein Objekt ist ein Umgebungs-Kill (killEnemy(g, e, 'prop'), +50 % Punkte).
   Texte: prop.*, fx.prop.*, fx.mired in js/i18n.js
   ========================================================= */

/* from = erste Welle, near = Band neben dem Barbaren [min, max] (px; die ersten beiden Objekte, links und rechts),
   gap/edge = Abstand zueinander, zum Arenarand (px), view = Abstand zum Bildrand, wo die Portale aufgehen (px),
   fling = ab diesem Rückstoß (px/s) gilt ein Körper als geschleudert, score = Punkteaufschlag des Umgebungs-Kills,
   label = so lange (s) nach der Wellenankündigung steht der Name über dem Objekt,
   rise = so lange (s) brechen sie zu Wellenbeginn aus dem Boden, riseGap = Versatz je Objekt (s; rein optisch),
  avoidWait = so lange (s) zögern Schützen und Wächter vor einem gemiedenen Objekt zwischen sich und dem Barbaren (propAvoid).
   Schaden an Gegnern als Anteil ihres Lebens (foe, Champions elite), am Barbaren dmg × Wellenschaden × propsHurt.
   column: kicks = Tritte bis zum Sturz, fall = Fallzeit (s), len = Länge am Boden, stun = Betäubung, rubble = Liegezeit
   thorns: w = Breite, hold = Festhängen (s), slow = Tempo beim Durchqueren, cd = Abklingzeit je Körper
   quicksand: w = Breite, slow = Tempo darin, roll = Faktor auf die Rolle, hold = Festhängen Hineingetretener (s)
   keg: roll = Rolltempo, rollMax = längste Rollzeit, r = Explosionsradius, fuse = Lunte bei Feuer, chain = Lunte
        in der Kettenreaktion, kb = Rückstoß
   fissure: w = Breite, every = Abstand des Aufbrechens (s; im Albtraum jeder zweite Herzschlag), warn = Vorwarnung,
            open = so lange steht die Glut, burn = Brand am Barbaren (s, dps)
   bell: w = Breite, r = Reichweite des Schlags, stagger = Taumeln (s), rings = Schläge, bis sie zerbricht
   pyre: w = Breite, burn = Brand am Barbaren (s, dps), cleanse = so nah brennt die Fäulnis aus (px)
   tidepool: w = Breite, slip = so lange liegen Hineingetretene (s), foe/elite = Schaden eines Blitzes im Tümpel
   catapult: w = Breite, range = Wurfweite (px), warn = Warnband am Einschlag (s), r = halbe Breite des Einschlags,
             dmg = Grundschaden am Barbaren, stun = Betäubung Überlebender (s)
   ice: w = Breite, foe/elite = Aufprall Hineingetretener an Wand oder Objekt, ash = so viel langsamer glimmen Aschehäufchen darauf
   bones: w = Breite, kicks = Tritte, bis er verbraucht ist, n = Splitter je Tritt, range = Reichweite (px), speed = Flugtempo
   snowball: Aufprall der von der Schneewalze (Frostoger) Mitgerissenen
   egg: w = Breite, gold = Gold beim Zerschmettern, rage = Wut, hatch = so lange (s), bis ein Drakling schlüpft
   mirror: w = Breite, h = Höhe der Spiegelfläche (px), hits = Hiebe, bis er zerspringt, foe/elite = Schaden zurückgeworfener Geschosse
   wyrmfire, gravwell: Schaden an Gegnern durch den Drachenruf des Schuppenritters bzw. die Schwerkraftkugel des Sternensehers */
const PROP = {
  from: 2, near: [150, 280], gap: 200, edge: 120, view: 110, fling: 90, score: 1.5, label: 4.5, rise: 0.45, riseGap: 0.22, avoidWait: 1.5,
  column: { kicks: 2, fall: 0.6, len: 160, foe: 1, elite: 0.6, dmg: 18, stun: 1.2, rubble: 3 },
  thorns: { w: 96, foe: 0.25, elite: 0.15, dmg: 6, hold: 0.6, slow: 0.7, cd: 0.8 },
  quicksand: { w: 140, slow: 0.5, roll: 0.6, hold: 1.5 },
  keg: { roll: 420, rollMax: 1.6, r: 80, fuse: 0.8, chain: 0.25, foe: 0.8, elite: 0.5, dmg: 18, kb: 340 },
  fissure: { w: 70, every: [6, 8], warn: 1, open: 0.6, foe: 0.3, elite: 0.18, dmg: 12, burn: 2.5, dps: 3 },
  bell: { w: 40, r: 200, stagger: 1.2, rings: 2 },
  pyre: { w: 60, foe: 0.35, elite: 0.2, burn: [2.5, 4], cleanse: 80 },
  tidepool: { w: 100, slip: 1, foe: 0.5, elite: 0.3 },
  catapult: { w: 56, range: 420, warn: 0.8, r: 70, foe: 0.9, elite: 0.55, dmg: 20, stun: 1.0 },
  ice: { w: 140, foe: 0.45, elite: 0.28, ash: 0.5 },
  bones: { w: 50, kicks: 2, n: 5, range: 260, speed: 720, foe: 0.22, elite: 0.12, hits: 2, trail: 70 },
  snowball: { foe: 0.4, elite: 0.25 },
  egg: { w: 28, gold: 30, rage: 20, hatch: 20 },
  mirror: { w: 30, h: 96, hits: 2, foe: 0.6, elite: 0.35 },
  wyrmfire: { foe: 0.5, elite: 0.3 },
  gravwell: { foe: 0.45, elite: 0.25 },
  wyrmshadow: { foe: 0.6, elite: 0.35 },   // Feuerstreifen des Zwischenfalls (Kill „VERBRANNT AUS DER HÖHE“)
};
const PROP_REALM = { ruins: 'column', forest: 'thorns', swamp: 'quicksand', cave: 'keg', graveyard: 'bell', blight: 'pyre', shore: 'tidepool', field: 'catapult', pass: 'ice', desert: 'bones', lair: 'egg', spire: 'mirror', hell: 'fissure' };
const PROP_IDS = ['column', 'thorns', 'quicksand', 'keg', 'bell', 'pyre', 'tidepool', 'catapult', 'ice', 'bones', 'egg', 'mirror', 'fissure'];
// Breite am Boden (für Abstände, Portale und Kontakt)
const propW = (o) => ({ column: 32, thorns: PROP.thorns.w, quicksand: PROP.quicksand.w, keg: 30, bell: PROP.bell.w, pyre: PROP.pyre.w, tidepool: PROP.tidepool.w, catapult: PROP.catapult.w, ice: PROP.ice.w, bones: PROP.bones.w, egg: PROP.egg.w, mirror: PROP.mirror.w, fissure: PROP.fissure.w }[o.id]);

// ?prop=keg bzw. ?prop=column,thorns: diese Objekte in jeder Welle, auch außerhalb ihres Reichs (zählt nicht für Rekorde)
const START_PROP = (() => {
  const v = new URLSearchParams(location.search).get('prop');
  const list = v ? [...new Set(v.split(','))].filter((id) => PROP_IDS.includes(id)) : [];
  return list.length ? list : null;
})();

/* ---------- Würfeln (startWave) ---------- */
function rollProps(n, g) {
  if (g.stage !== 'wave' || g.boss) return [];
  const W = runTier().waves;
  let k = W.props[0] + ((Math.random() * (W.props[1] - W.props[0] + 1)) | 0);
  let ids;
  if (START_PROP) {
    k = Math.max(k, START_PROP.length);
    ids = Array.from({ length: k }, (_, i) => START_PROP[i % START_PROP.length]);
  } else {
    if (n < PROP.from) return [];
    const b = biomeFor(n).id;
    // Höllengemäuer: die Lavaspalte und dazu Objekte der früheren Reiche dieses Durchgangs (wie die Gegner dort)
    const earlier = realmOrder().slice(0, -1).map((id) => PROP_REALM[id]).filter(Boolean);
    if (b === 'hell') ids = ['fissure', ...Array.from({ length: k }, () => pick(earlier))];
    else ids = Array.from({ length: k }, () => PROP_REALM[b] || 'column');
  }
  /* Stellen: mitten ins Kampfgeschehen. Das erste Objekt im Band neben dem Barbaren (Seite gewürfelt, sonst die andere),
     das zweite im Band auf der Gegenseite, weitere irgendwo im Bild – notfalls irgendwo in der Arena.
     Das Bild wird aus dem Barbaren berechnet (die Kamera zieht nach); den Streifen am Bildrand, wo die Portale
     aufgehen, lassen sie frei. Nie näher als near[0] am Barbaren, damit niemand im Treibsand beginnt. */
  const p = g.player, out = [];
  const N = PROP.near, aL = Arena.l + PROP.edge, aR = Arena.r - PROP.edge;
  const vl = clamp(p.x - VIEW_W / 2, Arena.l, Arena.r - VIEW_W);
  const lo = Math.max(aL, vl + PROP.view), hi = Math.min(aR, vl + VIEW_W - PROP.view);
  const free = (x) => Math.abs(x - p.x) >= N[0] && !out.some((o) => Math.abs(o.x - x) < PROP.gap);
  const band = (s) => [() => p.x + s * rand(N[0], N[1]), lo, hi];
  const view = [() => rand(lo, hi), lo, hi], arena = [() => rand(aL, aR), aL, aR];
  const first = Math.random() < 0.5 ? -1 : 1;
  for (const id of ids) {
    const i = out.length;
    const s = i === 1 ? -Math.sign(out[0].x - p.x) : first;
    const steps = i === 0 ? [band(s), band(-s), view, arena] : i === 1 ? [band(s), view, arena] : [view, arena];
    let x = null;
    for (const [draw, a, b] of steps) {
      for (let k = 0; k < 30 && x === null; k++) {
        const c = draw();
        if (c >= a && c <= b && free(c)) x = c;
      }
      if (x !== null) break;
    }
    if (x === null) continue;
    const o = newProp(id, x);
    o.delay = out.length * PROP.riseGap;    // brechen nacheinander aus dem Boden
    out.push(o);
  }
  return out;
}

/* ---------- Auftritt zu Wellenbeginn (rein optisch) ---------- */
// 0 → 1, während das Objekt aus dem Boden bricht (flache breiten sich aus); o.t läuft in updateProps
const propRise = (o) => clamp((o.t - (o.delay || 0)) / PROP.rise, 0, 1);
const PROP_TALL = { column: 1, bell: 1, catapult: 1, mirror: 1, pyre: 1 };
const PROP_FLAT = { quicksand: 1, ice: 1, tidepool: 1, fissure: 1 };
function propLand(g, o) {
  const hw = propW(o) / 2;
  const colors = PROP_FLAT[o.id] ? { quicksand: ['#4a3e2a', '#6a5a3a', '#8a7a4a'], ice: ['#e8f6ff', '#a8d8f0', '#ffffff'], tidepool: ['#a8d8f0', '#e0f4ff', '#5a8aa8'], fissure: ['#ffb35a', '#ff7a2a', '#3a2a20'] }[o.id]
    : ['#8a7a6a', '#5a4e44', '#b8a890', '#3a3040'];
  fxBurst(g, o.x, GROUND_Y - 4, { n: PROP_TALL[o.id] ? 22 : 14, jx: hw + 6, colors, angle: -Math.PI / 2, spread: 1.4, speed: [40, 180], life: [0.3, 0.7], size: [1.5, 3], grav: 600 });
  addShake(g, PROP_TALL[o.id] ? 4 : 2);
  if (o.id === 'quicksand') Sfx.squelch();
  else if (o.id === 'tidepool') Sfx.splash();
  else if (o.id === 'ice') Sfx.iceBreak();
  else if (PROP_TALL[o.id]) Sfx.propCreak();
}

function newProp(id, x) {
  const o = { id, x, t: 0, dead: false };
  if (id === 'column') Object.assign(o, { state: 'stand', hits: 0, wob: 0, dir: 1, fallT: 0, downT: 0 });
  if (id === 'keg') Object.assign(o, { state: 'idle', vx: 0, rollT: 0, fuse: 0, spin: 0 });
  if (id === 'fissure') Object.assign(o, { cd: rand(2, PROP.fissure.every[0]), warn: 0, open: 0, hit: null });
  if (id === 'bell') Object.assign(o, { rings: 0, ringT: 0 });
  if (id === 'catapult') Object.assign(o, { fired: false, arm: 0, dir: 1 });
  if (id === 'bones') Object.assign(o, { kicks: 0, cd: 0 });
  if (id === 'egg') Object.assign(o, { hatchT: PROP.egg.hatch, wob: 0 });
  if (id === 'mirror') Object.assign(o, { face: Math.random() < 0.5 ? -1 : 1, hits: 0, flash: 0, turn: 0 });
  return o;
}

// Wellenende: was übrig ist, versinkt in Staub
function clearProps(g) {
  for (const o of g.props) {
    fxBurst(g, o.x, GROUND_Y - 6, { n: 12, jx: propW(o) / 2, colors: ['#3a3040', '#5a5060', '#7a6a50'], angle: -Math.PI / 2, spread: 1, speed: [20, 80], life: [0.4, 0.8], grav: -20, ground: false });
  }
  g.props = [];
}

// Portal fällt in ein Objekt: zur Seite rücken (zum nächsten Rand des Objekts)
function propClear(g, x) {
  for (const o of g.props) {
    const hw = propW(o) / 2 + 24;
    if (Math.abs(x - o.x) >= hw) continue;
    const l = o.x - hw, r = o.x + hw;
    x = (x - l < r - x && l > Arena.l + 30) || r > Arena.r - 30 ? l : r;
  }
  return clamp(x, Arena.l + 30, Arena.r - 30);
}

/* ---------- Schaden ---------- */
const propFoes = (g) => !!runTier().waves.propsFoes;
const propDmg = (g, base) => Math.max(1, Math.round(base * g.diff.dmg * runTier().waves.propsHurt));

// Treffer an einem Gegner; Rückgabe: erschlagen?
function propHit(g, e, id, kb, dir, staggerT) {
  const P = PROP[id];
  const dmg = Math.max(1, Math.round(e.maxHp * (e.elite ? P.elite : P.foe)));
  const killed = e.takeHit(dmg, kb, dir, staggerT, 'prop');
  const tt = trait(e);
  if (tt && tt.onHit) tt.onHit(e, g, 'prop');
  affixDo(e, 'onHit', g, 'prop');
  fxText(g, e.x + rand(-8, 8), e.y - e.h - 10, fmtInt(dmg), '#ffcf6a', 15, 0.7);
  if (killed) { e.propKill = id; killEnemy(g, e, 'prop'); }
  return killed;
}

// Schaden am Barbaren, der gerade von einem Treffer geschleudert wird (seine Unverwundbarkeit läuft schon):
// zählt trotzdem, nur Rolle, Wirbel, Erdspalter und Gottmodus schützen
function propHurtPlayer(g, n) {
  const p = g.player;
  if (p.dead || Dev.god || p.whirl || p.smashInvuln || p.dodgeInvuln) return;
  Stats.hurt(Math.min(n, p.hp));
  p.hp -= n;
  p.calmT = 0;
  g.waveDamaged = true;
  Deeds.on('hurt');
  g.hurtFlash = Math.max(g.hurtFlash, 0.3);
  fxText(g, p.x, p.y - 100, '−' + fmtInt(n), '#ff5a4a', 18, 0.8);
  if (p.hp <= 0 && !cheatDeath(g)) playerDie(g);
}

/* ---------- Auslöser von außen ---------- */
// Tritt (Barbar oder Schattenbarbar): a = laufender Angriff (jedes Objekt nur einmal je Tritt)
function propKick(g, box, dir, a) {
  if (!g.props.length) return;
  a.props = a.props || new Set();
  for (const o of g.props) {
    if (o.dead || a.props.has(o)) continue;
    const hw = propW(o) / 2;
    if (o.x + hw < box.x - 8 || o.x - hw > box.x + box.w + 8) continue;
    if (o.id === 'column' && o.state === 'stand') {
      a.props.add(o);
      columnKicked(g, o, dir);
    } else if (o.id === 'keg' && o.state !== 'roll') {
      a.props.add(o);
      kegRoll(g, o, dir);
      if (a === g.player.attack) o.kicked = true;   // vom Barbaren getreten (Ruhmestat „Eigenes Pulver“)
    } else if (o.id === 'bell' && !(o.ringT > 0)) {
      a.props.add(o);
      bellRing(g, o);
    } else if (o.id === 'catapult' && !o.fired) {
      a.props.add(o);
      catapultFire(g, o, dir);
    } else if (o.id === 'bones' && !(o.cd > 0)) {
      a.props.add(o);
      if (a.cfg && a.cfg.drill) bonesScatter(g, o);   // der Reißwirbel bohrt hindurch: er zerstiebt ohne Splitter
      else bonesKick(g, o, dir);
    } else if (o.id === 'egg') {
      a.props.add(o);
      eggSmash(g, o, !a.byShadow);                   // der Schattenbarbar zertritt es ohne Lohn; der Reißwirbel durchbohrt es
    } else if (o.id === 'mirror' && !(a.cfg && a.cfg.drill)) {   // am Spiegel prallt der Reißwirbel ab (drillStep)
      a.props.add(o);
      mirrorTurn(g, o, -o.face);
    }
  }
}

// Hieb: zwei Hiebe zerschlagen den Runenspiegel
function propSlash(g, box, a) {
  if (!g.props.length) return;
  a.props = a.props || new Set();
  for (const o of g.props) {
    if (o.dead || o.id !== 'mirror' || a.props.has(o)) continue;
    if (o.x + propW(o) / 2 < box.x - 4 || o.x - propW(o) / 2 > box.x + box.w + 4) continue;
    a.props.add(o);
    o.hits++; o.flash = 0.2;
    fxSparks(g, o.x, GROUND_Y - 60, -(Math.sign(o.x - g.player.x) || 1), ['#ffffff', '#e0c8ff', '#a070ff'], 10);
    Sfx.mirrorChime();
    if (o.hits >= PROP.mirror.hits) mirrorShatter(g, o);
  }
}

// Erdspalter: Säulen stürzen vom Barbaren weg, Fässer rollen davon
// dir: feste Fallrichtung (Raubvogelsturz), sonst vom Aufprall weg
function propSmash(g, p, rad, dir0 = 0) {
  for (const o of g.props) {
    if (o.dead || Math.abs(o.x - p.x) - propW(o) / 2 > rad) continue;
    const dir = dir0 || (o.x >= p.x ? 1 : -1);
    if (o.id === 'column' && o.state === 'stand') columnFall(g, o, dir);
    else if (o.id === 'keg' && o.state !== 'roll') kegRoll(g, o, dir);
    else if (o.id === 'bell' && !(o.ringT > 0)) bellRing(g, o);
    else if (o.id === 'catapult' && !o.fired) catapultFire(g, o, dir);
    else if (o.id === 'bones') { if (dir0) bonesKick(g, o, dir0); bonesScatter(g, o); }   // Raubvogelsturz: der Fächer fliegt nach vorn
    else if (o.id === 'egg') eggSmash(g, o, true);
    else if (o.id === 'mirror') mirrorTurn(g, o, dir);   // Raubvogelsturz: in Sturzrichtung, sonst vom Aufprall weg
  }
}

// Totenglocke läutet (Tritt, Erdspalter, Schatten): Gegner ringsum taumeln, aber ein Grabhund steigt neben ihr auf (ohne Gold);
// nach dem zweiten Schlag zerbricht sie
function bellRing(g, o) {
  const B = PROP.bell;
  o.rings++; o.ringT = 0.9;
  Sfx.toll();
  addShake(g, 4);
  g.rings.push({ x: o.x, t: 0, dur: 0.5, r: B.r });
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.duelist || e.bounty || Math.abs(e.x - o.x) > B.r) continue;
    e.stagger(B.stagger);
    fxText(g, e.x, e.y - e.h - 20, tr('fx.tolled'), '#c8d8ff', 13, 0.8);
  }
  if (g.stage === 'wave' && !g.boss) {
    const side = g.player.x >= o.x ? -1 : 1;
    const e = new Enemy('gravehound', clamp(o.x + side * 40, Arena.l + 30, Arena.r - 30), g.diff, {});
    e.summoned = true; e.noGold = true;
    e.facing = -side;
    g.enemies.push(e);
    dust(g, e.x, 8);
  }
  if (o.rings >= B.rings) {
    o.dead = true;
    fxBurst(g, o.x, GROUND_Y - 60, { n: 26, jx: 20, jy: 30, colors: ['#8a6a3a', '#c89a50', '#4a3a2a'], angle: -Math.PI / 2, spread: 2, speed: [60, 220], life: [0.4, 0.8], size: [1.5, 3.5], grav: 700 });
    fxText(g, o.x, GROUND_Y - 120, tr('fx.bellBroken'), '#ffcf6a', 14, 1.0);
  }
}

// Erdriss (Grakhul): die Schockwelle stößt Objekte an, sobald ihre Front sie erreicht (from = Front im letzten Schritt)
function propRift(g, h, from) {
  for (const o of g.props) {
    if (o.dead) continue;
    const d = Math.abs(o.x - h.x) - propW(o) / 2;
    if (d > h.front || d <= from) continue;
    const dir = o.x >= h.x ? 1 : -1;
    if (o.id === 'column' && o.state === 'stand') columnFall(g, o, dir);
    else if (o.id === 'keg' && o.state !== 'roll') kegRoll(g, o, dir);
    else if (o.id === 'bell' && !(o.ringT > 0)) bellRing(g, o);
    else if (o.id === 'catapult' && !o.fired) catapultFire(g, o, dir);
    else if (o.id === 'bones') bonesScatter(g, o);
    else if (o.id === 'egg') eggSmash(g, o, true);
    else if (o.id === 'mirror') mirrorTurn(g, o, dir);
  }
}

// Verwaistes Katapult: der Wurfarm schnellt hoch, ein Brocken fliegt im Bogen in Wurfrichtung (einmal je Welle)
function catapultFire(g, o, dir) {
  const C = PROP.catapult;
  o.fired = true; o.arm = 0; o.dir = dir;
  const tx = clamp(o.x + dir * C.range, Arena.l + 40, Arena.r - 40);
  g.hazards.push({ kind: 'boulder', x0: o.x, x: tx, t: 0, warn: C.warn, r: C.r });
  addShake(g, 3);
  Sfx.catapult();
}

// Brocken schlägt ein: trifft alle im Einschlag, den Barbaren eingeschlossen (Umgebungs-Kill „ZERSCHMETTERT“)
function boulderImpact(g, h) {
  const C = PROP.catapult, p = g.player;
  for (const e of g.enemies) {
    if (e.dead || e.ghost || Math.abs(e.x - h.x) - e.w / 2 > h.r) continue;
    if (!propHit(g, e, 'catapult', 260, e.x >= h.x ? 1 : -1, 0.5)) e.stun(C.stun);
  }
  if (!p.dead && Math.abs(p.x - h.x) < h.r + p.w / 2 && p.y > GROUND_Y - 120) damagePlayer(g, propDmg(g, C.dmg), h.x, { unblockable: true });
  douseAshes(g, h.x - h.r, h.x + h.r);
  breakBarricades(g, h.x - h.r, h.x + h.r, 2);
  fxBurst(g, h.x, GROUND_Y - 6, { n: 34, jx: h.r * 0.6, colors: ['#8a7a6a', '#5a4e44', '#b8a890', '#3a3040'], angle: -Math.PI / 2, spread: 1.6, speed: [80, 320], life: [0.4, 0.9], size: [1.5, 3.5], grav: 800 });
  addShake(g, 12);
  Sfx.propCrash();
}

/* ---------- Knochenhügel (Knochenwüste) ---------- */
// Tritt: ein Fächer aus Knochensplittern fliegt in Blickrichtung und trifft jeden Gegner darin (Kill „DURCHBOHRT“)
function bonesKick(g, o, dir) {
  const B = PROP.bones;
  o.kicks++; o.cd = 0.35;
  g.hazards.push({ kind: 'splinters', x: o.x, dir, t: 0, front: 0, hit: new Map(), n: B.n });
  fxBurst(g, o.x, GROUND_Y - 14, { n: 14, jx: 14, colors: ['#e8e0c8', '#b8ac90', '#7a705c'], angle: dir > 0 ? -0.3 : Math.PI + 0.3, spread: 0.7, speed: [120, 320], life: [0.25, 0.5], size: [1, 2.4], grav: 600 });
  addShake(g, 3);
  Sfx.bonesKick();
  if (o.kicks >= B.kicks) bonesScatter(g, o);
}
// verbraucht oder vom Erdspalter verstreut: zerfällt ohne Splitter
function bonesScatter(g, o) {
  if (o.dead) return;
  o.dead = true;
  if (o.meal) o.meal.dead = true;
  fxBurst(g, o.x, GROUND_Y - 10, { n: 26, jx: 20, colors: ['#e8e0c8', '#b8ac90', '#7a705c', '#4a4234'], angle: -Math.PI / 2, spread: 2, speed: [60, 220], life: [0.4, 0.8], size: [1.5, 3], grav: 700 });
  Sfx.bones();
}
// je Schritt (js/traits.js updateHazards): die Splitterfront fliegt bis zur Reichweite. Der Fächer trifft mehrfach:
// wen die Front erfasst, den treffen die nachfliegenden Splitter B.trail px später noch einmal (höchstens B.hits)
function updateSplinters(g, h, dt) {
  const B = PROP.bones;
  const from = h.front;
  h.front = Math.min(B.range, h.front + B.speed * dt);
  const a = h.x + h.dir * from, b = h.x + h.dir * h.front, lo = Math.min(a, b), hi = Math.max(a, b);
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.duelist || e.y < GROUND_Y - 90) continue;
    const seen = h.hit.get(e);
    if (seen) {
      if (seen.n >= B.hits || h.front < Math.min(seen.at + B.trail, B.range)) continue;
    } else if (e.x + e.w / 2 < lo || e.x - e.w / 2 > hi) continue;
    h.hit.set(e, { n: (seen ? seen.n : 0) + 1, at: seen ? seen.at : h.front });
    propHit(g, e, 'bones', 160, h.dir, 0.45);
    fxBurst(g, e.x, e.y - e.h * 0.5, { n: 6, jx: e.w / 3, jy: e.h / 4, colors: e.T.blood, angle: h.dir > 0 ? 0 : Math.PI, spread: 1, speed: [60, 200], life: [0.2, 0.4], grav: 700 });
  }
  if (h.front >= B.range && (h.endT = (h.endT || 0) + dt) > 0.05) h.dead = true;   // ein Schritt Nachlauf für die letzten Splitter
}

/* ---------- Drachenei (Drachenhort) ---------- */
// zerschmettert (Tritt, Erdspalter, Reißwirbel): Gold und Wut – zertreten Gegner es, bleibt nur Schale
function eggSmash(g, o, reward) {
  if (o.dead) return;
  o.dead = true;
  const E = PROP.egg;
  fxBurst(g, o.x, GROUND_Y - 16, { n: 24, jx: 10, jy: 10, colors: ['#e8d8a0', '#a8402a', '#ffd34a', '#5a2a14'], angle: -Math.PI / 2, spread: 1.8, speed: [60, 240], life: [0.3, 0.7], size: [1.5, 3], grav: 700 });
  Sfx.eggCrack();
  addShake(g, 2);
  if (!reward) return;
  spillGold(g, o.x, GROUND_Y - 24, Math.round(E.gold * runTier().gold * g.player.mods.goldMul * (g.player.buffs.crowcoin ? SHOP_BUFF.crowcoin : 1)));   // Krähenmünze
  g.player.gainEnergy(E.rage);
  fxText(g, o.x, GROUND_Y - 70, tr('fx.eggSmashed'), '#ffd34a', 14, 1.0);
}
// die Zeit ist um (oder Feuer): ein Drakling schlüpft – mit Gold
function eggHatch(g, o) {
  if (o.dead) return;
  o.dead = true;
  fxBurst(g, o.x, GROUND_Y - 16, { n: 18, jx: 10, jy: 10, colors: ['#e8d8a0', '#c8b080', '#5a2a14'], angle: -Math.PI / 2, spread: 1.6, speed: [40, 180], life: [0.3, 0.6], size: [1.5, 3], grav: 700 });
  Sfx.eggCrack();
  if (g.stage !== 'wave' || g.boss) return;
  const e = new Enemy('drakeling', o.x, g.diff, {});
  e.summoned = true;
  e.facing = g.player.x >= o.x ? 1 : -1;
  e.state = 'move'; e.spawnAlpha = 1;
  g.enemies.push(e);
  fxText(g, o.x, GROUND_Y - 70, tr('fx.eggHatch'), '#ff9a5a', 14, 1.0);
}
function updateEgg(g, o, dt, live) {
  o.wob = Math.max(0, o.wob - dt);
  // zerdrückt: Ansturm und Schneewalze (Albtraum: Gegner lösen Objekte aus)
  if (propFoes(g)) {
    for (const e of g.enemies) if (!e.dead && e.state === 'charge' && Math.abs(e.x - o.x) < e.w / 2 + PROP.egg.w / 2) { eggSmash(g, o, false); return; }
    for (const h of g.hazards) if (h.kind === 'snowball' && !h.dead && !(h.delay > 0) && Math.abs(h.x - o.x) < h.r + PROP.egg.w / 2) { eggSmash(g, o, false); return; }
  }
  if (!live) return;
  // im brennenden Bannkreis schlüpft es doppelt so schnell – eine bewusste Falle
  const warm = g.hazards.some((h) => h.kind === 'ward' && h.burn && Math.abs(h.x - o.x) < h.w);
  o.hatchT -= dt * (warm ? 2 : 1);
  if (o.hatchT < 4 && Math.random() < dt * (6 - o.hatchT)) o.wob = 0.15;   // es rührt sich
  if (o.hatchT <= 0) eggHatch(g, o);
}

/* ---------- Runenspiegel (Sternenturm) ---------- */
// die Spiegelseite zeigt nach o.face; ein Tritt dreht sie um, Erdspalter vom Aufprall weg (Raubvogelsturz in Sturzrichtung)
function mirrorTurn(g, o, face) {
  if (o.dead || o.face === face) return;
  o.face = face; o.turn = 0.25;
  fxText(g, o.x, GROUND_Y - 120, tr('fx.mirrorTurn'), '#d8c0ff', 13, 0.8);
  Sfx.mirrorChime();
}
function mirrorShatter(g, o) {
  if (o.dead) return;
  o.dead = true;
  fxBurst(g, o.x, GROUND_Y - 60, { n: 30, jx: 12, jy: 40, colors: ['#ffffff', '#e0c8ff', '#a070ff', '#5a3a8a'], spread: Math.PI * 2, speed: [80, 280], life: [0.3, 0.7], size: [1, 2.6], grav: 700 });
  fxText(g, o.x, GROUND_Y - 130, tr('fx.mirrorBroken'), '#d8c0ff', 14, 1.0);
  Sfx.glassBreak();
  addShake(g, 3);
}
// wirft Geschosse zurück, die auf die Spiegelseite treffen – gegnerische treffen dann Gegner (Umgebungs-Kill „GESPIEGELT“)
function updateMirror(g, o, dt) {
  o.flash = Math.max(0, o.flash - dt); o.turn = Math.max(0, o.turn - dt);
  for (const a of g.arrows) {
    if (a.dead || a.boss || a.lob || a.friendly || a.mirrorAt === o) continue;
    if (a.y < GROUND_Y - PROP.mirror.h - 10 || Math.abs(a.x - o.x) > 14) continue;
    if (Math.sign(a.vx) !== -o.face || (a.x - o.x) * o.face < -6) continue;   // nur von der Spiegelseite her
    a.vx = -a.vx; a.vy = 0; a.friendly = true; a.mirrored = true; a.life = 3; a.line = false; a.mirrorAt = o;
    a.x = o.x + o.face * 16;
    o.flash = 0.3;
    fxSparks(g, o.x + o.face * 8, a.y, o.face, ['#ffffff', '#e0c8ff', '#a070ff'], 10);
    Sfx.mirrorChime();
  }
}
// steht ein Spiegel zwischen Schütze und Barbar, dessen Spiegelseite zum Schützen zeigt? (Schützen meiden die Schusslinie)
const mirrorBetween = (g, x0, x1) => !!g.props && g.props.some((o) => !o.dead && o.id === 'mirror'
  && (o.x - x0) * (o.x - x1) < 0 && Math.sign(x0 - o.x) === o.face);

/* ---------- Eisfläche (Frostpass) ---------- */
// ein festes Objekt bei x (Aufprall schlitternder Gegner, Schneewalze des Frostogers)
const solidPropAt = (g, x, r) => g.props.find((o) => !o.dead && Math.abs(o.x - x) < propW(o) / 2 + r
  && ((o.id === 'column' && o.state === 'stand') || o.id === 'keg' || o.id === 'bell' || o.id === 'catapult' || o.id === 'bones' || o.id === 'mirror'));
// taut: aus der Eisfläche wird ein Gezeitentümpel
function iceThaw(g, o) {
  o.id = 'tidepool';
  fxBurst(g, o.x, GROUND_Y - 6, { n: 22, jx: PROP.ice.w * 0.4, colors: ['#e8f6ff', '#a8d8f0', '#ffffff'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.6, 1.2], size: [1.5, 3], grav: -30, drag: 1, ground: false });
  fxText(g, o.x, GROUND_Y - 70, tr('fx.iceThawed'), '#a8d8ff', 13, 0.9);
  Sfx.splash();
}
// Schlittern Hineingetretener: an der Arenawand oder einem festen Objekt zerschellen sie (Umgebungs-Kill „ZERSCHELLT“)
function updateIceSlides(g) {
  for (const e of g.enemies) {
    const S = e.iceSlide;
    if (!S || e.dead) continue;
    const dir = Math.sign(e.kbVx) || S.dir;
    const wall = e.x <= Arena.l + 21 || e.x >= Arena.r - 21;
    const prop = !wall && solidPropAt(g, e.x + dir * e.w / 2, 4);
    if (wall || prop) {
      e.iceSlide = null; e.kbVx = 0;
      fxBurst(g, e.x + dir * e.w / 2, e.y - e.h * 0.5, { n: 18, jx: 6, jy: e.h / 3, colors: ['#ffffff', '#c8ecff', '#7ac0f0', ...e.T.blood], angle: dir > 0 ? Math.PI : 0, spread: 1.4, speed: [80, 260], life: [0.25, 0.5], size: [1.5, 3], grav: 600 });
      addShake(g, 5);
      Sfx.iceBreak();
      if (!propHit(g, e, 'ice', 0, -dir, 0.6)) e.stun(0.8);
      if (prop && prop.id === 'column') columnKicked(g, prop, dir);
      else if (prop && prop.id === 'keg' && prop.state !== 'roll') kegRoll(g, prop, dir);
      else if (prop && prop.id === 'bell' && !(prop.ringT > 0)) bellRing(g, prop);
    } else if (Math.abs(e.kbVx) < 40) e.iceSlide = null;
  }
}

// steht x in einem Gezeitentümpel? (Blitze treffen jeden darin, js/traits.js)
const inTidepool = (g, x) => !!g.props && g.props.some((o) => !o.dead && o.id === 'tidepool' && Math.abs(x - o.x) < PROP.tidepool.w / 2);

// Feuer an Stelle x im Radius r: Fässer fangen Feuer. by = 'foe' (Feuer eines Gegners: zündet nur, wenn propsFoes),
// 'chain' (Explosion eines Fasses: kurze Lunte) oder 'world' (Barbar, Blitz, Zwischenfälle)
function propFire(g, x, r, by) {
  // Raureif des Eisschamanen taut unter jedem Feuer (auch im brennenden Bannkreis)
  for (const h of g.hazards) {
    if (h.kind !== 'rime' || h.dead || h.delay > 0 || Math.abs(h.x - x) > r + h.w / 2) continue;
    h.dead = true;
    fxBurst(g, h.x, GROUND_Y - 4, { n: 12, jx: h.w * 0.4, colors: ['#e8f6ff', '#a8d8f0', '#ffffff'], angle: -Math.PI / 2, spread: 0.8, speed: [20, 70], life: [0.4, 0.8], size: [1, 2.4], grav: -30, ground: false });
  }
  if (!g.props || !g.props.length || (by === 'foe' && !propFoes(g))) return;
  for (const o of g.props) if (!o.dead && o.id === 'ice' && Math.abs(o.x - x) < r + PROP.ice.w / 2) iceThaw(g, o);   // Feuer taut die Eisfläche
  // Feuer lässt Dracheneier sofort schlüpfen – im brennenden Bannkreis nur doppelt so schnell (updateEgg)
  if (by !== 'ward') for (const o of g.props) if (!o.dead && o.id === 'egg' && Math.abs(o.x - x) < r + PROP.egg.w / 2) eggHatch(g, o);
  for (const o of g.props) {
    if (o.dead || o.id !== 'keg' || o.fuse > 0 || Math.abs(o.x - x) > r + 14) continue;
    kegLight(g, o, by === 'chain' ? PROP.keg.chain : PROP.keg.fuse);
  }
}

/* Ausweichen: Schützen und Wächter laufen nicht freiwillig in Treibsand, Dornenhecke oder eine glühende bzw. offene
   Lavaspalte – sie bleiben davor stehen. Wer einen Angriff vorhat (hasToken) oder gerade vorrückt (pressing), läuft durch;
   wer schon drinsteht, darf hinaus. Liegt das Objekt zwischen ihm und dem Barbaren, wartet er höchstens PROP.avoidWait
   und geht dann doch hindurch – sonst hinge er dort fest (und hielte bei der Zange das Token der Gegenseite).
   Springer und Schwergewichte rennen weiter blind hinein. Gibt das gekürzte Lauftempo zurück. */
function propAvoid(g, e, vx, dt) {
  if (!vx || !g.props.length || e.hasToken || e.pressing || e.bounty || e.duelist || (e.T.role !== 'ranged' && e.T.role !== 'guard')) { e.avoidT = 0; return vx; }
  const dir = Math.sign(vx), ahead = e.x + dir * (e.w / 2 + 12), px = g.player.x;
  for (const o of g.props) {
    if (o.dead || !(o.id === 'quicksand' || o.id === 'thorns' || o.id === 'pyre' || o.id === 'tidepool' || o.id === 'ice' || (o.id === 'fissure' && (o.warn > 0 || o.open > 0)))) continue;
    const hw = propW(o) / 2;
    if (Math.abs(e.x - o.x) < hw) continue;                       // steht schon drin: hinaus darf er
    if (Math.sign(o.x - e.x) !== dir || Math.abs(ahead - o.x) >= hw) continue;
    // zwischen ihm und dem Barbaren: nur kurz zögern; weicht er vom Barbaren zurück, bleibt er davor stehen
    const between = Math.sign(px - e.x) === dir && Math.abs(o.x - e.x) < Math.abs(px - e.x);
    if (!between) { e.avoidT = 0; return 0; }
    e.avoidT = (e.avoidT || 0) + dt;
    return e.avoidT >= PROP.avoidWait ? vx : 0;
  }
  e.avoidT = 0;
  return vx;
}

// Erdbeben (Ereignis): alle Lavaspalten brechen sofort auf
function propQuake(g) {
  for (const o of g.props) if (o.id === 'fissure' && !o.warn && !o.open) o.warn = 0.15;
}

/* ---------- Wankende Säule ---------- */
function columnKicked(g, o, dir) {
  o.hits++;
  o.wob = 0.5; o.dir = dir;
  fxBurst(g, o.x, GROUND_Y - 60, { n: 10, jx: 12, jy: 40, colors: ['#8a7a6a', '#5a4e44', '#b8a890'], angle: -Math.PI / 2, spread: 2, speed: [40, 140], life: [0.3, 0.6], grav: 700 });
  if (o.hits >= PROP.column.kicks) columnFall(g, o, dir);
  else Sfx.propCreak();
}

function columnFall(g, o, dir) {
  o.state = 'fall'; o.dir = dir; o.fallT = 0;
  Sfx.propCreak();
}

function columnImpact(g, o) {
  const C = PROP.column, p = g.player;
  o.state = 'down'; o.downT = 0;
  const x0 = Math.min(o.x, o.x + o.dir * C.len), x1 = Math.max(o.x, o.x + o.dir * C.len);
  let slain = 0;
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.x + e.w / 2 < x0 || e.x - e.w / 2 > x1) continue;
    if (!propHit(g, e, 'column', 200, o.dir, 0.4)) e.stun(C.stun);
    else slain++;
  }
  Deeds.on('props', 'column', slain);   // Ruhmestat „Säulensturz“
  if (!p.dead && p.x + p.w / 2 > x0 && p.x - p.w / 2 < x1 && p.y > GROUND_Y - 70) {
    damagePlayer(g, propDmg(g, C.dmg), o.x, { unblockable: true });
  }
  douseAshes(g, x0, x1);      // Trümmerstaub löscht Aschehäufchen
  for (let x = x0; x < x1; x += 24) fxBurst(g, x, GROUND_Y - 6, { n: 4, jx: 12, colors: ['#8a7a6a', '#5a4e44', '#b8a890', '#3a3040'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 240], life: [0.4, 0.9], grav: 700 });
  addShake(g, 10);
  addDebris(g, o.x + o.dir * C.len * 0.6);
  Sfx.propCrash();
}

/* ---------- Pulverfass ---------- */
function kegRoll(g, o, dir) {
  o.state = 'roll'; o.vx = dir * PROP.keg.roll; o.rollT = 0;
  Sfx.kegRoll();
}

function kegLight(g, o, fuse) {
  o.fuse = o.fuseMax = fuse;
  if (o.state === 'idle') o.state = 'lit';
  Sfx.fuse();
}

function kegBlast(g, o) {
  const K = PROP.keg;
  o.dead = true;
  let slain = 0;
  for (const e of g.enemies) {
    if (e.dead || e.ghost || Math.abs(e.x - o.x) - e.w / 2 > K.r) continue;
    if (propHit(g, e, 'keg', K.kb, e.x >= o.x ? 1 : -1, 0.6)) slain++;
  }
  Deeds.on('props', 'keg', slain);   // Ruhmestat „Pulverdampf“
  addDebris(g, o.x, 'wood');
  // trifft den Barbaren im Radius (unblockbar, die Rolle schützt); zündet weitere Fässer (propFire über explode)
  Deeds.during(o.kicked ? 'kegSelf' : null, () => explode(g, o.x, K.r, propDmg(g, K.dmg), ['#ffd34a', '#ff7a2a', '#ffffff', '#c83a14'], undefined, 'chain'));
}

/* ---------- je Schritt (js/game.js updateWorld) ---------- */
function updateProps(g, dt) {
  const p = g.player;
  if (!g.props.length) return;
  g.propLabelT = Math.max(0, (g.propLabelT || 0) - (g.waveIntroT > 0 ? 0 : dt));
  const live = g.stage === 'wave' && !g.boss && g.waveIntroT <= 0 && !g.gate && !p.dead;
  for (const o of g.props) {
    if (o.dead) continue;
    // Auftritt: das erste Objekt lässt den Boden grollen, jedes wirft beim Durchbruch Staub auf
    if (!o.up) {
      if (!o.shook) { o.shook = true; if (!(o.delay > 0)) Sfx.rumble(0.7); }
      const q = propRise(o);
      if (q > 0 && q < 1 && Math.random() < dt * 40) fxBurst(g, o.x + rand(-1, 1) * propW(o) / 2, GROUND_Y - 2, { n: 1, colors: ['#8a7a6a', '#5a4e44', '#3a3040'], angle: -Math.PI / 2, spread: 1, speed: [30, 120], life: [0.2, 0.5], size: [1, 2.4], grav: 500 });
    }
    o.t += dt;
    if (!o.up && propRise(o) >= 1) { o.up = true; propLand(g, o); }
    const hw = propW(o) / 2;
    const over = (x, w) => Math.abs(x - o.x) < hw + w / 2;
    switch (o.id) {
      case 'column': updateColumn(g, o, dt); break;
      case 'thorns':
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.y < GROUND_Y - 40 || !over(e.x, e.w * 0.5)) continue;
          setMire(e, PROP.thorns.slow);
          if (Math.abs(e.kbVx) > PROP.fling && !(e.propCd > 0)) {   // hineingeschleudert: aufgespießt
            e.propCd = PROP.thorns.cd;
            const dir = Math.sign(e.kbVx) || 1;
            thornFx(g, e.x, e.y - e.h * 0.4);
            if (!propHit(g, e, 'thorns', 0, dir, PROP.thorns.hold)) e.kbVx = 0;
          }
        }
        if (!p.dead && p.y > GROUND_Y - 40 && over(p.x, p.w * 0.5)) {
          setMire(p, PROP.thorns.slow);
          if (Math.abs(p.kbVx) > PROP.fling && !(p.propCd > 0)) {
            p.propCd = PROP.thorns.cd;
            p.kbVx = 0;
            p.landT = Math.max(p.landT, PROP.thorns.hold);
            thornFx(g, p.x, p.y - 40);
            fxText(g, p.x, p.y - 124, tr('fx.prop.thorns'), '#9ad84a', 13, 0.8);
            propHurtPlayer(g, propDmg(g, PROP.thorns.dmg));
          }
        }
        break;
      case 'quicksand': {
        const Q = PROP.quicksand;
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.y < GROUND_Y - 4 || !over(e.x, e.w * 0.3)) continue;
          setMire(e, Q.slow);
          if (Math.abs(e.kbVx) > PROP.fling && !(e.propCd > 0)) {   // hineingetreten: steckt fest
            e.propCd = Q.hold + 0.5;
            e.kbVx = 0;
            e.stagger(Q.hold);
            e.mired = Q.hold;
            mudFx(g, e.x);
            fxText(g, e.x, e.y - e.h - 30, tr('fx.mired'), '#b8a878', 14, 1.0);
            Sfx.squelch();
          }
        }
        if (!p.dead && p.onGround && over(p.x, p.w * 0.3)) setMire(p, Q.slow);
        // Aschehäufchen versinken
        for (const a of g.ashes) {
          if (a.dead || !a.rise || Math.abs(a.x - o.x) > hw) continue;
          a.dead = true;
          mudFx(g, a.x);
          Sfx.squelch();
        }
        break;
      }
      case 'keg': updateKeg(g, o, dt); break;
      case 'fissure': updateFissure(g, o, dt, live); break;
      case 'bell': if (o.ringT > 0) o.ringT -= dt; break;
      case 'pyre': {        // Scheiterhaufen: brennt, verbrennt Hineingetretene, frisst Aschehäufchen und Fäulnis
        const P = PROP.pyre;
        scorch(g, o.x, hw, dt, 'pyre');                            // wer darin verbrennt: Umgebungs-Kill „VERBRANNT“
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.y < GROUND_Y - 30 || !over(e.x, e.w * 0.5)) continue;
          if (e.hex) e.hex = null;                                  // das Fluchmal verbrennt
          if (Math.abs(e.kbVx) > PROP.fling && !(e.propCd > 0)) { e.propCd = 1; propHit(g, e, 'pyre', 0, Math.sign(e.kbVx) || 1, 0.8); }
        }
        for (const a of g.ashes) if (!a.dead && Math.abs(a.x - o.x) < hw) { a.dead = true; fxBurst(g, a.x, GROUND_Y - 6, { n: 10, jx: 8, colors: ['#ffb35a', '#ff7a2a', '#3a3438'], angle: -Math.PI / 2, spread: 0.6, speed: [40, 120], life: [0.3, 0.6], grav: -60, add: true, ground: false }); }
        if (!p.dead && p.onGround && over(p.x, p.w * 0.5)) afflict(g, 'fire', P.burn[0], P.burn[1]);
        if (p.blight && !p.dead && Math.abs(p.x - o.x) < P.cleanse + hw) {
          p.blight.burn = (p.blight.burn || 0) + dt; p.blight.pyreAt = g.time;
          if (p.blight.burn >= BLIGHT.pyre) { p.blight = null; fxText(g, p.x, p.y - 120, tr('fx.blightBurned'), '#ffcf6a', 14, 0.9); Sfx.burn(); }
        } else if (p.blight && g.time - (p.blight.pyreAt || 0) > 0.2) p.blight.burn = 0;   // wer weggeht, fängt von vorn an
        if (Math.random() < dt * 30) fxBurst(g, o.x + rand(-hw * 0.6, hw * 0.6), GROUND_Y - rand(10, 50), { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [40, 120], life: [0.3, 0.7], size: [1.5, 3], grav: -60, add: true, ground: false });
        break;
      }
      case 'tidepool': {    // Gezeitentümpel: durchnässt – Brand erlischt, Asche erlischt, Hineingetretene rutschen aus
        const T = PROP.tidepool;
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.y < GROUND_Y - 4 || !over(e.x, e.w * 0.3)) continue;
          if (Math.abs(e.kbVx) > PROP.fling && !(e.propCd > 0)) {
            e.propCd = T.slip + 0.6;
            e.stagger(T.slip);
            fxBurst(g, e.x, GROUND_Y - 4, { n: 16, jx: 14, colors: ['#a8d8f0', '#e0f4ff', '#5a8aa8'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 220], life: [0.3, 0.6], grav: 800 });
            fxText(g, e.x, e.y - e.h - 30, tr('fx.slipped'), '#a8d8ff', 14, 1.0);
            Sfx.splash();
          }
        }
        if (!p.dead && p.onGround && over(p.x, p.w * 0.3)) {
          if (p.dot && p.dot.kind === 'fire') { p.dot = null; fxText(g, p.x, p.y - 120, tr('fx.doused'), '#a8d8ff', 13, 0.8); Sfx.splash(); }
          if (Math.abs(p.vx) > 40 && Math.random() < dt * 10) fxBurst(g, p.x, GROUND_Y - 2, { n: 2, jx: 8, colors: ['#a8d8f0', '#e0f4ff'], angle: -Math.PI / 2, spread: 1, speed: [40, 120], life: [0.2, 0.4], grav: 600 });
        }
        if (g.ashes.length) douseAshes(g, o.x - hw, o.x + hw);   // Aschehäufchen darin erlöschen
        break;
      }
      case 'catapult':
        if (o.fired) o.arm = Math.min(1, o.arm + dt * 6);
        else updateCatapult(g, o);
        break;
      case 'ice': {         // Eisfläche: alle rutschen, Hineingetretene schlittern weit; Asche glimmt langsamer
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e.y < GROUND_Y - 4 || !over(e.x, e.w * 0.3)) continue;
          e.iceT = 0.12;
          if (Math.abs(e.kbVx) > PROP.fling && !e.iceSlide && !(e.propCd > 0)) {
            e.iceSlide = { dir: Math.sign(e.kbVx) };
            e.propCd = 0.6;
            if (e.state !== 'stagger') e.stagger(0.6);
            fxText(g, e.x, e.y - e.h - 30, tr('fx.sliding'), '#c8ecff', 14, 0.9);
          }
          if (Math.abs(e.kbVx) > 60 && Math.random() < dt * 20) fxBurst(g, e.x, GROUND_Y - 2, { n: 1, jx: 6, colors: ['#ffffff', '#c8ecff'], angle: -Math.PI / 2, spread: 1.2, speed: [20, 80], life: [0.2, 0.4], grav: 300 });
        }
        if (!p.dead && p.onGround && over(p.x, p.w * 0.3)) p.iceT = 0.12;
        for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - o.x) < hw) a.t -= dt * PROP.ice.ash;   // glimmt doppelt so lange
        break;
      }
      case 'bones':         // Knochenhügel: der erwachte Ghul frisst daran wie an Überresten (js/traits.js)
        if (o.cd > 0) o.cd -= dt;
        if (o.meal && o.meal.dead) bonesScatter(g, o);
        else if (!o.meal) { o.meal = { x: o.x, type: 'bonecolossus', t: 0, rise: false, life: 1e9, mound: true }; g.ashes.push(o.meal); }
        break;
      case 'egg': updateEgg(g, o, dt, live); break;
      case 'mirror': updateMirror(g, o, dt); break;
    }
  }
  updateIceSlides(g);
  // Feuerquellen zünden Fässer: Feuersäule, Glutkrater, Glutspur, Blitz, Lavaflut
  if (g.props.some((o) => !o.dead && ((o.id === 'keg' && !(o.fuse > 0)) || o.id === 'ice' || o.id === 'egg'))) {
    for (const h of g.hazards) {
      if (h.kind === 'pillar' && h.lit) propFire(g, h.x, HAZARD.pillar.w / 2, h.src ? 'foe' : 'world');
      else if (h.kind === 'crater') propFire(g, h.x, CRATER.w / 2, 'world');
      else if (h.kind === 'ward' && h.burn) propFire(g, h.x, h.w, 'ward');    // brennender Bannkreis (Vesh'kar + Glutkrater)
      else if (h.kind === 'ember') propFire(g, h.x, AFFIX.blazing.w / 2, 'foe');
      else if (h.kind === 'bolt' && h.struck) propFire(g, h.x, BOLT.r, 'world');
      else if (h.kind === 'lava' && h.w > 0) {
        const edge = h.side < 0 ? Arena.l + h.w * ARENA_W : Arena.r - h.w * ARENA_W;
        for (const o of g.props) if (o.id === 'keg' && !o.dead && !(o.fuse > 0) && (h.side < 0 ? o.x < edge : o.x > edge)) kegLight(g, o, PROP.keg.fuse);
      }
    }
  }
  for (const e of g.enemies) if (e.propCd > 0) e.propCd -= dt;
  if (p.propCd > 0) p.propCd -= dt;
  g.props = g.props.filter((o) => !o.dead);
}

// verlangsamt (Hecke, Treibsand): wirkt einen kurzen Moment, solange man darin steht
function setMire(o, k) {
  if (!(o.mireT > 0)) o.mireK = 1;
  o.mireT = 0.1;
  o.mireK = Math.min(o.mireK, k);
}

// Albtraum: Ansturm, Schildstoß und Letzter Ansturm lösen das Katapult aus – es wirft in ihre Laufrichtung
function updateCatapult(g, o) {
  if (!propFoes(g)) return;
  for (const e of g.enemies) {
    if (e.dead || Math.abs(e.x - o.x) > e.w / 2 + 16) continue;
    if (e.state === 'charge' || e.state === 'laststand' || (e.state === 'attack' && e.special === 'bash')) { catapultFire(g, o, e.facing); break; }
  }
}

function updateColumn(g, o, dt) {
  const C = PROP.column;
  o.wob = Math.max(0, o.wob - dt);
  if (o.state === 'stand') {
    // Albtraum: Ansturm und Schildstoß werfen die Säule um – in Laufrichtung
    if (propFoes(g)) {
      for (const e of g.enemies) {
        if (e.dead || Math.abs(e.x - o.x) > e.w / 2 + 16) continue;
        if (e.state === 'charge' || (e.state === 'attack' && e.special === 'bash')) { columnFall(g, o, e.facing); break; }
      }
    }
  } else if (o.state === 'fall') {
    o.fallT += dt;
    if (o.fallT >= C.fall) columnImpact(g, o);
  } else {
    o.downT += dt;
    if (o.downT >= C.rubble) o.dead = true;
  }
}

function updateKeg(g, o, dt) {
  const K = PROP.keg;
  if (o.fuse > 0) {
    o.fuse -= dt;
    if (Math.random() < dt * 30) fxBurst(g, o.x + 4, GROUND_Y - 34, { n: 1, colors: ['#ffe080', '#ffb35a', '#ffffff'], angle: -Math.PI / 2, spread: 1.4, speed: [30, 90], life: [0.15, 0.3], size: [1, 2], grav: 200, add: true, ground: false });
    if (o.fuse <= 0) { kegBlast(g, o); return; }
  }
  if (o.state !== 'roll') return;
  o.rollT += dt;
  o.x += o.vx * dt;
  o.spin += o.vx * dt;
  if (Math.random() < dt * 20) dust(g, o.x);
  let hit = o.x < Arena.l + 20 || o.x > Arena.r - 20 || o.rollT >= K.rollMax;
  if (!hit) {
    for (const e of g.enemies) {
      if (e.dead || e.ghost || e.y < GROUND_Y - 30 || Math.abs(e.x - o.x) > e.w / 2 + 14) continue;
      hit = true; break;
    }
  }
  if (hit) { o.x = clamp(o.x, Arena.l + 20, Arena.r - 20); kegBlast(g, o); }
}

function updateFissure(g, o, dt, live) {
  const F = PROP.fissure, p = g.player;
  if (o.open > 0) {
    o.open -= dt;
    // wer jetzt darüber steht (oder hineingetreten wird), brennt – jeder nur einmal je Aufbrechen
    const hw = F.w / 2;
    for (const e of g.enemies) {
      if (e.dead || e.ghost || o.hit.has(e) || e.y < GROUND_Y - 30 || Math.abs(e.x - o.x) > hw + e.w * 0.25) continue;
      o.hit.add(e);
      fireFx(g, e.x, e.y - e.h * 0.4);
      for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - o.x) < hw + 10) riseAsh(g, a, true);
      propHit(g, e, 'fissure', 160, e.x >= o.x ? 1 : -1, 0.5);
    }
    if (!p.dead && !o.hit.has(p) && p.y > GROUND_Y - 40 && Math.abs(p.x - o.x) < hw + p.w * 0.25) {
      o.hit.add(p);
      if (damagePlayer(g, propDmg(g, F.dmg), o.x, { unblockable: true }) === 'hit') afflict(g, 'fire', F.burn, F.dps);
    }
    if (Math.random() < dt * 60) fxBurst(g, o.x + rand(-hw, hw), GROUND_Y - rand(0, 90), { n: 1, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 0.4, speed: [80, 220], life: [0.2, 0.5], size: [1.5, 3], grav: -100, add: true, ground: false });
    if (o.open <= 0) { o.open = 0; o.cd = rand(F.every[0], F.every[1]); }
    return;
  }
  if (o.warn > 0) {
    o.warn -= dt;
    if (Math.random() < dt * 20) fxBurst(g, o.x + rand(-F.w / 2, F.w / 2), GROUND_Y - 2, { n: 1, colors: ['#ffb35a', '#ff7a2a'], angle: -Math.PI / 2, spread: 0.5, speed: [30, 90], life: [0.2, 0.4], size: [1, 2], grav: 100, add: true, ground: false });
    if (o.warn <= 0) {
      o.warn = 0; o.open = F.open; o.hit = new Set();
      for (const a of g.ashes) if (!a.dead && a.rise && Math.abs(a.x - o.x) < F.w / 2 + 10) riseAsh(g, a, true);   // Asche steht sofort auf
      addShake(g, 4);
      Sfx.pillar();
    }
    return;
  }
  if (!live) return;
  if (runTier().dream) {
    // Albtraum: auf jeden zweiten Herzschlag (die ungeraden – nicht mit dem Albdruck auf Schlag 0)
    const c = TIER_BEAT * 2, ph = (((g.time + F.warn - TIER_BEAT) % c) + c) % c;
    if (o.beatPrev !== undefined && ph < o.beatPrev) { o.warn = F.warn; Sfx.rumble(); }
    o.beatPrev = ph;
    return;
  }
  o.cd -= dt;
  if (o.cd <= 0) { o.warn = F.warn; Sfx.rumble(); }
}

function thornFx(g, x, y) {
  fxBurst(g, x, y, { n: 12, jx: 10, jy: 12, colors: ['#9ad84a', '#4a6a2a', '#a01818', '#e8ffb0'], angle: -Math.PI / 2, spread: 2.4, speed: [40, 180], life: [0.2, 0.5], size: [1, 2.4], grav: 500 });
  Sfx.thorn();
}
function mudFx(g, x) {
  fxBurst(g, x, GROUND_Y - 4, { n: 16, jx: 14, colors: ['#4a3e2a', '#6a5a3a', '#2a2418', '#8a7a4a'], angle: -Math.PI / 2, spread: 1.4, speed: [60, 200], life: [0.3, 0.7], grav: 800 });
}
function fireFx(g, x, y) {
  fxBurst(g, x, y, { n: 14, jx: 10, jy: 16, colors: ['#ffe080', '#ff9a3a', '#ff4a1a'], angle: -Math.PI / 2, spread: 1.2, speed: [40, 160], life: [0.3, 0.6], size: [1.5, 3], grav: -80, add: true, ground: false });
}
