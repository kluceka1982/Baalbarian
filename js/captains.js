'use strict';

/* =========================================================
   Champion-Hauptleute und Leibgarde (Blutadel, ab v0.9.4) – Konzept: docs/blutadel.md §3.1–3.2

   Hauptmann (ab Hart, NG_PLUS[n].captains je Reich): ein Champion aus dem Roster des Reichs (zu CAPTAIN.heavy ein
   Schwergewicht, sonst ein Schildträger; im Höllengemäuer aus pathRealms()), mit Maßstab CAPTAIN.scale gezeichnet –
   Körper, Hieb und Sonderangriffe wachsen über e.scale mit (Enemy, js/traits.js). Leben captainHp eines gewöhnlichen
   Gegners seines Typs (mal heavyHp), Schaden × CAPTAIN.dmg, captainAffixes Affixe. Er erscheint nach at[0]–at[1] der
   Welle mit Banner und Kriegshorn, eigener Lebensbalken unten (drawCaptainBar in js/render.js), Name aus Vor- und
   Beiname je Reich (captain.first.<reich>, captain.epithet.<reich> in js/i18n.js).
   Leibwache: guards Schildträger seines Reichs (Leben × guardHp, nie Champions). Solange er lebt und der Barbar fern
   ist, stellen sie sich zwischen ihn und den Barbaren (bodyguardThink); fällt er, fliehen sie leaderless s.
   Lohn: score Punkte (× Stufe), Gold wie gold Champions (dropGold), ein Heiltrank oder heal Leben.

   Wann (captainDue): einmal je Reich in Abschnittswelle 3 (zur Hälfte) oder 4, in den Ruinen nur 4; nie in der Welle
   des Schattenbarbaren oder des Schattentribunals (steht einer von beiden im Reich noch für Abschnittswelle 4 aus,
   kommt der Hauptmann sicher in Abschnittswelle 3), nie bei Duell oder Leibgarde (ein Duell in Abschnittswelle 4 weicht ihm, captainLast). Im Endlosen Abstieg ab Kreis IV zwei je Reich (Abschnittswelle 2 und 4). Zählt nicht zum
   Überraschungsbudget. ?captain=1: in der ersten Welle (jede Stufe).

   Leibgarde (WAVE_EVENTS.warband, ab Hart): der Hauptmann kommt gleich zu Beginn; solange er lebt, heilen alle
   Nicht-Champions regen ihres Lebens je Sekunde (nicht verflucht oder blutend) und tragen ein Zeichen (warbandTick).
   ========================================================= */

// scale = Maßstab des Bilds, dmg = Faktor auf den Schaden, at = Platz in der Warteschlange (Anteil), guards = Leibwächter,
// guardHp = Faktor auf ihr Leben (ihr Platz vor ihm folgt den Körperbreiten und MOB.gap), score = Punkte,
// gold = Gold wie so viele Champions, heal = Lebensanteil, wenn der Gürtel voll ist, leaderless = Flucht der Leibwache (s),
// regen = Heilung je Sekunde (Leibgarde), heavy = Chance auf ein Schwergewicht, hpBase/affixBase = Werte für ?captain=1
// auf Normal, names = Einträge je Namensliste
const CAPTAIN = {
  scale: 1.2, dmg: 1.4, at: [0.5, 0.6], guards: 2, guardHp: 1.3,
  score: 2500, gold: 3, heal: 0.25, leaderless: 1.5, regen: 0.02, heavy: 0.6, hpBase: 4, affixBase: 2, names: 4,
};

// Waffenspitze im Bild „attack“ (Einheiten ab Bodenpunkt, Maßstab 1; gemessen an den Sprite-Bögen, deckende Pixel × 2).
// Beim Hauptmann folgt die Reichweite dem gezeichneten Hieb (Enemy.reach): max(T.reach, tip) × scale. Die Schildträger
// reichen schon mit T.reach weiter als ihr Bild (Vorstoß im Schlag) und stehen darum nicht hier.
const CAPTAIN_TIP = {
  brute: 108, treant: 110, troll: 104, warlord: 108, demon: 116, gravedigger: 114, colossus: 108,
  barnacle: 116, wardrummer: 104, frostogre: 110, bonecolossus: 110, hoardgolem: 110, voidcolossus: 110,
};

// Kommt in Welle n ein fester Hauptmann? shadow = der Schattenbarbar tritt in dieser Welle auf
function captainDue(n, shadow) {
  if (shadow) return false;
  const ev = waveEvent(g);
  if (ev && (ev.captain || ev.duel || ev.tribunal)) return false;
  if (START_CAPTAIN > 0 && n === START_WAVE) return true;
  const count = runTier().captains || 0;
  const b = biomeFor(n), done = g.captainDone[b.id] || 0;
  if (done >= count) return false;
  const k = n - realmFrom(b);   // Abschnittswelle − 1
  // steht der Schatten im Reich noch aus, kann er Abschnittswelle 4 belegen (shadowDue); ebenso das Tribunal (tribunalPlan)
  const shadowOpen = (shadowOn() && !g.shadowDone[b.id] && b.id !== realmOrder()[0]) || g.tribunalAt === realmFrom(b) + 3;
  if (count >= 2) return k === 1 || k === 3 || (k === 2 && (count - done >= 2 || shadowOpen));
  if (b.id === realmOrder()[0]) return k === 3;
  return (k === 2 && (shadowOpen || Math.random() < 0.5)) || k === 3;
}

// letzte Gelegenheit im Reich (Abschnittswelle 4), ein fester Hauptmann steht noch aus – ein Duell weicht ihm (startWave)
function captainLast(n) {
  const b = biomeFor(n), count = runTier().captains || 0;
  return (g.captainDone[b.id] || 0) < count && n - realmFrom(b) >= 3;
}

// Einträge für die Warteschlange: der Hauptmann, dahinter seine Leibwache
function captainEntries(n, warband) {
  const T = runTier();
  const src = n > 20 ? pick(pathRealms()) : biomeFor(n);
  const type = Math.random() < CAPTAIN.heavy ? src.roster.heavy : src.roster.guard;
  const k = (T.captainAffixes || CAPTAIN.affixBase) + (hauntOn('lordsblood') ? 1 : 0);   // Fürstenblut (Heimsuchung): ein Affix mehr
  const list = [{ type, elite: true, captain: true, warband: !!warband, affixes: rollAffixes(type, T, k),
    name: [src.id, Math.floor(Math.random() * CAPTAIN.names), Math.floor(Math.random() * CAPTAIN.names)] }];
  for (let i = 0; i < CAPTAIN.guards; i++) list.push({ type: src.roster.guard, elite: false, hpMul: CAPTAIN.guardHp, bodyguard: true, guardIx: i });
  return list;
}

// in startWave (js/game.js) nach dem Schattenbarbaren: fester Hauptmann bzw. Leibgarde in die Warteschlange
function captainQueue(g, n, shadow) {
  const ev = waveEvent(g);
  const warband = !!(ev && ev.captain);
  if (!warband && !captainDue(n, shadow)) return;
  const q = g.queue;
  // Leibgarde: gleich hinter den zwei leichten Springern; fester Hauptmann nach 50–60 % der Welle
  const at = warband ? Math.min(2, q.length) : Math.floor(q.length * rand(CAPTAIN.at[0], CAPTAIN.at[1]));
  q.splice(at, 0, ...captainEntries(n, warband));
  if (!warband) { const id = biomeFor(n).id; g.captainDone[id] = (g.captainDone[id] || 0) + 1; }
}

// voller Name (Vor- und Beiname je Reich), folgt der Sprache
function captainName(e) {
  const [realm, i, j] = e.cname || ['ruins', 0, 0];
  const first = tr('captain.first.' + realm), epi = tr('captain.epithet.' + realm);
  return tr('captain.name', { first: first[i % first.length], epithet: epi[j % epi.length] });
}

// aus spawnEnemy (js/game.js): Hauptmann erscheint bzw. ein Leibwächter schließt sich ihm an
function captainSpawn(g, e, entry) {
  if (entry.bodyguard) {
    const c = g.captain;
    e.guardOf = c && !c.dead ? c : null;
    e.guardIx = entry.guardIx || 0;
    return;
  }
  if (!entry.captain) return;
  e.cname = entry.name;
  e.warbandLord = !!entry.warband;
  g.captain = e;
  g.captainBar = { lag: 1, t: 0 };   // Verzögerungs-Balken und Einblenden (drawCaptainBar)
  fxBurst(g, e.x, GROUND_Y - e.h / 2, {
    n: 26, jx: 14, jy: e.h / 2, colors: ['#1a0a12', '#5a0a1a', '#a01a2a', '#ffd34a'],
    angle: -Math.PI / 2, spread: 2.5, speed: [10, 80], life: [0.6, 1.2], grav: -40, ground: false,
  });
  addShake(g, 4);
  pushBanner(() => ({ title: tr('captain.banner'), sub: captainName(e) }), { dur: 2.4, elite: true, sfx: 'captainHorn' });
}

// aus killEnemy (js/combat.js): Lohn, Ruhmestaten, die Leibwache flieht
function captainSlain(g, e) {
  const p = g.player;
  const pts = addScore(g, CAPTAIN.score);
  fxText(g, e.x, e.y - e.h - 64, tr('fx.captainSlain', { n: fmtInt(pts) }), '#ffd34a', 20, 1.8);
  if (p.potions < potionMax(p)) {
    p.potions++; p.potionFlash = 0.5;
    fxText(g, p.x, p.y - 128, tr('fx.captainPotion'), '#ff7a6a', 15, 1.4);
    Sfx.potion();
  } else healPlayer(g, p.maxHp * CAPTAIN.heal);
  Stats.add('captains');
  const guarded = g.enemies.some((o) => !o.dead && o.guardOf === e) || g.queue.some((q) => q.bodyguard);
  Deeds.on('captain', { untouched: !e.deedHit, guarded });
  let n = 0;
  for (const o of g.enemies) {
    if (o.dead || o.guardOf !== e) continue;
    o.guardOf = null;
    o.rout(CAPTAIN.leaderless);
    n++;
  }
  for (const q of g.queue) q.bodyguard = false;   // Nachzügler kommen ohne Herrn
  if (n) fxText(g, e.x, e.y - e.h - 88, tr('fx.leaderless'), '#ffd34a', 15, 1.3);
  addShake(g, 8);
  fxBurst(g, e.x, e.y - e.h / 2, { n: 30, jx: e.w / 2, jy: e.h / 2, colors: ['#ffd34a', '#c89a2a', '#a01a2a', '#3a0a0a'], angle: -Math.PI / 2, spread: 2.2, speed: [40, 180], life: [0.6, 1.2], size: [1.5, 3.5], grav: 200, ground: false });
  if (g.captain === e) g.captain = null;
}

// aus Enemy.think: ein Leibwächter hält sich vor seinem Hauptmann, bis der Barbar herankommt (true = erledigt)
function bodyguardThink(e, g, p, dist, dir) {
  const c = e.guardOf;
  if (!c) return false;
  if (c.dead) { e.guardOf = null; return false; }
  if (dist <= e.reach + p.w / 2 + 40) return false;   // der Barbar ist da: kämpfen wie jeder andere
  const side = p.x >= c.x ? 1 : -1;
  // Schulter an Schulter vor ihm: so dicht, wie der Schwarmabstand es zulässt (separateEnemies in js/entities.js)
  const step = e.w + MOB.gap + 4, first = (c.w + e.w) / 2 + MOB.gap + 4;
  const spot = clamp(c.x + side * (first + (e.guardIx || 0) * step), Arena.l + 30, Arena.r - 30);
  const d = spot - e.x;
  e.vx = Math.abs(d) > 10 ? Math.sign(d) * e.pace : 0;
  e.facing = dir;
  return true;
}

// Leibgarde: solange ihr Hauptmann lebt, heilen alle Nicht-Champions (Fluchmale und Blutung halten sie auf)
// (dazu der Verzögerungs-Balken und das Einblenden des Hauptmann-Balkens, drawCaptainBar in js/render.js)
function warbandTick(g, dt) {
  const c = g.captain;
  const cb = g.captainBar;
  if (c && cb) { cb.t = (cb.t || 0) + dt; cb.lag = Math.max(c.hp / c.maxHp, cb.lag - dt * 0.4); }
  const on = !!(c && !c.dead && c.warbandLord && g.stage === 'wave');
  for (const e of g.enemies) {
    if (e.dead) continue;
    e.warband = on && !e.elite && !e.duelist && !e.bounty;
    if (!e.warband || e.state === 'spawn' || e.hex || e.bleed || e.hp >= e.maxHp) continue;
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * CAPTAIN.regen * dt);
  }
}
