'use strict';

/* =========================================================
   Kampfsystem: Hitboxen, Schaden, Blocken, Rückstoß, Punkte
   ========================================================= */

/* Dornenrolle (Blutsegen): die Rolle durch einen Gegner verletzt ihn – jeden einmal je Rolle (GIFT.spikes) */
function rollSpikes(g, p, d) {
  const hit = d.spiked || (d.spiked = new Set());
  const box = { x: p.x - p.w / 2, y: p.y - PLAYER.crouchH, w: p.w, h: PLAYER.crouchH };
  for (const e of g.enemies) {
    if (e.dead || e.ghost || hit.has(e) || !aabb(box, e.hurtbox())) continue;
    hit.add(e);
    hitEnemy(g, e, Math.round(GIFT.spikes.dmg * boonN(p, 'spikes') * p.outMul), 0, d.dir, 'spikes', 0.2);
  }
}

function comboMult(g) {
  return 1 + Math.min(COMBO.max, Math.floor(g.comboHits / COMBO.hits)) * 0.5;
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
    // Schwarzgoblin springt davon – dem zweiten Schnitt der Doppelkralle (Rhazka) entkommt er nicht mehr
    if (tt && tt.evade && !(a.cut > 0) && tt.evade(e, g, a.type)) continue;
    // Körperlos (Geisterritter): der Hieb gleitet durch Schild und Leib – kein Treffer, keine Wut, keine Klingenkette
    if (tt && tt.intangible && tt.intangible(e, g, a.type)) { hitEnemy(g, e, 0, 0, dir, a.type, 0); continue; }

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
      // Frostwächter, festgefroren: weder Tritt noch Riposte noch Schildspalter brechen den Schild – nur Rücken und Erdspalter
      const rooted = tt && tt.rooted && tt.rooted(e, g, a.type);
      if (rooted) {
        fxSparks(g, sx, sy, -dir, ['#ffffff', '#c8ecff', '#7ac0f0'], 12);
        fxText(g, e.x, e.y - e.h - 16, tr(rooted), '#c8ecff', 13, 0.9);
        Sfx.clang();
        g.hitstop = Math.max(g.hitstop, 0.03);
        addShake(g, 2);
        a.shielded = a.shielded || new Set();
        if (tt.onShield && !a.shielded.has(e)) tt.onShield(e, g, a.type);
        a.shielded.add(e);
        if (a.type === 'slash' && p.perk('curse')) hexMark(g, e, dir);   // das Fluchmal sickert auch durch den Eisschild
        if (a.type === 'slash' && p.perk('bleed')) bleedOn(g, e);       // die Krallen finden die Fugen: Blutung trifft durch
        continue;
      }
      const cleaved = a.type === 'slash' && !a.riposte && cleaveCount(g, e, p);   // Schildspalter (Grakhul)
      // Schildwall der Geisterlegionäre: verschränkte Schilde – ein Tritt lässt keinen der beiden taumeln
      if (a.type === 'kick' && e.walled && !e.walled.dead) {
        e.kbVx = dir * 60; e.walled.kbVx = dir * 60;
        fxSparks(g, sx, sy, -dir, ['#ffffff', '#ffd0b0', '#d06a4a'], 12);
        fxText(g, e.x, e.y - e.h - 16, tr('fx.shieldWall'), '#ffb08a', 14, 0.9);
        Sfx.clang();
        g.hitstop = Math.max(g.hitstop, 0.04);
        addShake(g, 3);
        continue;
      }
      if (a.type === 'slash' && !a.riposte && !cleaved) {
        // Schild hält den Hieb ab – der erste Axthieb reißt ihn schon an
        e.kbVx = dir * 160;
        fxSparks(g, sx, sy, -dir, ['#ffffff', '#b8cfff', '#8fa8d8'], 10);
        fxText(g, e.x, e.y - e.h - 16, tr(e.cleaveN ? 'fx.shieldCracked' : 'fx.blockedKick'), '#9fb4d8', 13, 0.9);
        Sfx.clang();
        g.hitstop = Math.max(g.hitstop, 0.03);
        addShake(g, 2);
        // Gegenhieb, brennender Schild – je Angriff nur einmal (der Doppelschnitt kratzt zweimal am selben Schild)
        a.shielded = a.shielded || new Set();
        if (tt && tt.onShield && !a.shielded.has(e)) tt.onShield(e, g, 'slash');
        a.shielded.add(e);
        // Fluchmal (Vesh'kar): das Mal sickert durch den Schild – die Glut des brennenden Schilds frisst es
        if (a.type === 'slash' && p.perk('curse')) {
          if (tt && tt.burnShield) hexQuench(g, e);
          else hexMark(g, e, dir);
        }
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
      hitEnemy(g, e, strikeDmg(p, a, e), a.cfg.kb, dir, a.type, 0.55);
      lungeWound(g, p, a, e);
      if (!e.dead && a.type === 'kick' && tt && tt.onShield) tt.onShield(e, g, 'kick');   // erwachter Geweihjäger kontert auch den Tritt
      p.gainEnergy(a.cfg.energy);
      landed = true;
      continue;
    }

    hitEnemy(g, e, strikeDmg(p, a, e), a.cfg.kb, dir, a.type, a.shadowKick ? BOND.shadow.stagger : 0.25);   // Schattentritt: langes Taumeln
    lungeWound(g, p, a, e);
    p.gainEnergy(a.cfg.energy);
    landed = true;
  }

  // Aschenacht: ein Tritt löscht Aschehäufchen vor dem Barbaren
  if (a.type === 'kick' && g.ashes.length) douseAshes(g, box.x - ASH.kick / 2, box.x + box.w + ASH.kick / 2);
  // Arena-Objekte (js/arena.js): der Tritt wirft Säulen um und lässt Pulverfässer rollen
  if (a.type === 'kick') propKick(g, box, dir, a);
  else if (a.type === 'slash' && g.props.length) propSlash(g, box, a);   // zwei Hiebe zerschlagen den Runenspiegel
  // Barrikade des Pestbüttels: ein Tritt zerschlägt sie (verschärft: zwei)
  if (a.type === 'kick' && !a.walled && breakBarricades(g, box.x, box.x + box.w)) { a.walled = true; landed = true; }

  // Boss (js/bosses.js): Trefferzonen, dazu tritt der Tritt Geschosse zurück
  if (g.boss) {
    if (bossStrike(g, p, a, box) === 'hit') { p.gainEnergy(a.cfg.energy); landed = true; }
    if (a.type === 'kick') bossKick(g, p, a, box);
    else if (a.type === 'slash') bossSlashReturn(g, p, a, box);   // Malakars Arkankugeln zurückschlagen
  }

  // Erdstoß (Blutsegen): ein Tritt lässt alle Gegner ringsum taumeln
  if (landed && a.type === 'kick' && p.mods.quake && !a.quaked) {
    a.quaked = true;
    for (const e of g.enemies) {
      if (e.dead || e.ghost || Math.abs(e.x - p.x) - e.w / 2 > GIFT.quake.reach + p.w / 2) continue;
      e.stagger(GIFT.quake.stagger);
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

// Henkersaxt (Barbaren-Segen, Grakhul): Hiebe auf Taumelnde und Betäubte treffen härter
function strikeDmg(p, a, e) {
  return a.type === 'slash' && e.state === 'stagger' && boonN(p, 'g_sunder') ? Math.round(a.cfg.dmg * KIN.sunder.mul) : a.cfg.dmg;
}

// Durchstoß (Barbaren-Segen, Korvan): der Ausfallstich lässt bluten und taumeln
function lungeWound(g, p, a, e) {
  if (!a.lunge || e.dead || !boonN(p, 'k_pierce')) return;
  bleedOn(g, e);
  e.stagger(KIN.pierce.stagger);
}

// Schildspalter (Grakhul): zählt Axthiebe auf denselben Schild; true = dieser Hieb bricht ihn
// (auch für den Block des Schattenbarbaren, js/shadow.js)
function cleaveCount(g, e, p) {
  if (!p.perk('cleave')) return false;
  e.cleaveN = g.runTime - (e.cleaveAt ?? -99) <= CLEAVE.window + p.mx.cleaveWin ? (e.cleaveN || 0) + 1 : 1;
  e.cleaveAt = g.runTime;
  return e.cleaveN >= (boonN(p, 'g_sunder') ? 1 : CLEAVE.hits);   // Henkersaxt: schon der erste Hieb
}

/* ---------- Fluchmal (Vesh'kar, HEX in js/config.js) ----------
   Hieb, Seelensog und Blutbann setzen je ein Mal; beim letzten zerbirst der Fluch (Treffer der Art 'hex':
   durchschlägt Panzer und Standfestigkeit, bricht Gepanzert, stoppt Regeneration). Seelenernte: Wut je Fluchbruch. */
const HEX_KINDS = { slash: true, whirl: true, smash: true };
// true = der Fluch ist zerborsten
function hexMark(g, e, dir) {
  const p = g.player;
  if (!p.perk('curse') || e.dead || e.ghost) return false;
  const h = e.hex || (e.hex = { n: 0, t: 0, pop: 0 });
  h.n++; h.t = HEX.fade + p.mx.hexFade; h.pop = 0.25;
  if (h.n < HEX.max) { Sfx.hexMark(h.n); return false; }
  hexBurst(g, e, dir);
  return true;
}

function hexBurst(g, e, dir) {
  const p = g.player;
  e.hex = null;
  Stats.add('hexBursts');
  e.calmT = Math.min(e.calmT || 0, 2 - HEX.calm - p.mx.hexCalm);   // Moortroll: Regeneration ruht (setzt nach 2 s Ruhe ein)
  e.regen = false;
  if (p.perk('harvest')) p.gainEnergy(HEX.energy + p.mx.hexEnergy);  // Seelenernte (+ Meisterschaft)
  const x = e.x, y = e.y - e.h * 0.6;
  fxBurst(g, x, y, { n: 26, jx: e.w / 3, jy: e.h / 4, colors: ['#e0b0ff', '#a050e0', '#ff3a5a', '#5a1a8a'], angle: -Math.PI / 2, spread: Math.PI * 2, speed: [60, 240], life: [0.25, 0.6], size: [1.5, 3], grav: 0, add: true, drag: 3, ground: false });
  fxText(g, x, e.y - e.h - 44, tr('fx.hexBurst'), '#d8a0ff', 16, 1.0);
  g.rings.push({ x, t: 0, dur: 0.25, r: 46, hex: true });
  g.hitstop = Math.max(g.hitstop, 0.06);
  addShake(g, 5);
  Sfx.hexBurst();
  hitEnemy(g, e, Math.round((HEX.dmg + p.mx.hexDmg) * p.mods.slashDmg * p.mods.hexDmg * p.outMul), HEX.kb, dir, 'hex', HEX.stagger);
  hexGifts(g, p, x, e);
}

// Blutmahl: jeder Fluchbruch heilt · Seuchenfluch: je ein Mal springt auf die Umstehenden – deren Bruch springt nicht weiter
// (Barbaren-Segen, Vesh'kar; from = der Gegner, dessen Fluch zerbarst, am Boss null)
function hexGifts(g, p, x, from) {
  // Blutmahl (Barbaren-Segen) und Ernte-Phiole (Händler)
  const feast = (boonN(p, 'v_feast') ? KIN.feast.heal : 0) + p.mods.hexHeal;
  if (feast > 0 && !p.dead) healPlayer(g, feast, 15, 0.9);
  if (!boonN(p, 'v_spread') || g.hexSpread) return;
  g.hexSpread = true;
  for (const o of g.enemies.slice()) {
    if (o === from || o.dead || o.ghost || Math.abs(o.x - x) - o.w / 2 > KIN.spread.reach) continue;
    hexMark(g, o, o.x >= x ? 1 : -1);
  }
  g.hexSpread = false;
}

// Brennender Schild (Höllenritter): die Glut frisst das Mal, der Stab fängt kein Feuer
function hexQuench(g, e) {
  if (!e.hex) return;
  e.hex = null;
  fxText(g, e.x, e.y - e.h - 44, tr('fx.hexQuenched'), '#ff9a5a', 13, 0.9);
  fxBurst(g, e.x, e.y - e.h - 20, { n: 10, colors: ['#ffb35a', '#a050e0', '#3a2a30'], angle: -Math.PI / 2, spread: 0.8, speed: [30, 90], life: [0.3, 0.6], size: [1, 2], grav: -60, ground: false });
}

// Fluchmal am Boss: dieselbe Zählung, der Fluchbruch trifft dieselbe Zone (nur nach einem echten Treffer)
function bossHex(g, b, part, dir) {
  const p = g.player;
  if (!p.perk('curse') || !b || b.dead) return;
  if (g.runTime - (b.hexAt ?? -99) > HEX.fade + p.mx.hexFade) b.hexN = 0;
  b.hexAt = g.runTime;
  b.hexN = (b.hexN || 0) + 1;
  if (b.hexN < HEX.max) { Sfx.hexMark(b.hexN); return; }
  b.hexN = 0;
  Stats.add('hexBursts');
  if (p.perk('harvest')) p.gainEnergy(HEX.energy + p.mx.hexEnergy);
  const x = part.x + part.w / 2, y = part.y + part.h / 2;
  fxBurst(g, x, y, { n: 26, jx: 16, jy: 16, colors: ['#e0b0ff', '#a050e0', '#ff3a5a', '#5a1a8a'], angle: -Math.PI / 2, spread: Math.PI * 2, speed: [60, 240], life: [0.25, 0.6], size: [1.5, 3], grav: 0, add: true, drag: 3, ground: false });
  fxText(g, x, y - 50, tr('fx.hexBurst'), '#d8a0ff', 16, 1.0);
  Sfx.hexBurst();
  bossPartHit(g, b, part, (HEX.dmg + p.mx.hexDmg) * p.mods.slashDmg * p.mods.hexDmg * p.outMul, 'hex', dir);
  hexGifts(g, p, x, null);
}

function hitEnemy(g, e, dmg, kb, dir, kind, staggerT) {
  // Körperlos (Geisterritter): Hiebe, Wirbel und Fluchbruch gleiten durch ihn hindurch – kein Schaden, kein Mal, keine Blutung
  const tt0 = trait(e);
  if (tt0 && tt0.intangible && tt0.intangible(e, g, kind)) {
    if (!(e.phasedT > g.runTime)) {
      e.phasedT = g.runTime + 0.5;
      fxText(g, e.x, e.y - e.h - 20, tr('fx.phased'), '#a8ffe8', 13, 0.7);
      fxBurst(g, e.x, e.y - e.h * 0.55, { n: 8, jx: e.w / 3, jy: e.h / 3, colors: ['#a8ffe8', '#5ad0c0', '#e0fff8'], spread: Math.PI * 2, speed: [20, 70], life: [0.3, 0.6], size: [1, 2], grav: -30, add: true, ground: false });
      Sfx.evade();
    }
    return;
  }
  // Einigeln (Schlickkrabbe), Letzter Ansturm (Berserker): der Treffer prallt ab
  const defl = tt0 && tt0.deflect && tt0.deflect(e, g, kind);
  if (defl) {
    if (!(e.phasedT > g.runTime)) {
      e.phasedT = g.runTime + 0.35;
      fxText(g, e.x, e.y - e.h - 20, tr(defl), '#d8d0c0', 13, 0.7);
      fxSparks(g, e.x - dir * e.w * 0.3, e.y - e.h * 0.5, -dir, ['#ffffff', '#d8d0c0', '#a8b8c8'], 8);
      Sfx.clang();
    }
    e.kbVx = dir * 60;
    return;
  }
  if (tt0 && tt0.taken) dmg *= tt0.taken(e, g, kind);   // auf dem Rücken (Schlickkrabbe): mehr Schaden
  // Schuppensegen (Wyrmpriesterin): die nächsten Treffer halbiert – ein Tritt bricht den Segen
  if (e.scaleWard > 0) {
    if (kind === 'kick') {
      e.scaleWard = 0;
      fxText(g, e.x, e.y - e.h - 40, tr('fx.scaleWardBroken'), '#ffd34a', 14, 0.9);
      fxBurst(g, e.x, e.y - e.h * 0.55, { n: 16, jx: e.w / 3, jy: e.h / 3, colors: ['#ffd34a', '#fff0a0', '#c89a2a'], spread: Math.PI * 2, speed: [60, 200], life: [0.2, 0.45], size: [1, 2.4], grav: 300 });
      Sfx.shieldBreak();
    } else {
      dmg *= SCALEWARD.mul;
      e.scaleWard--;
      fxSparks(g, e.x - dir * e.w * 0.3, e.y - e.h * 0.55, -dir, ['#ffffff', '#ffd34a', '#c89a2a'], 6);
      if (!(e.wardFxT > g.runTime)) { e.wardFxT = g.runTime + 1.5; fxText(g, e.x, e.y - e.h - 40, tr('fx.scaleWarded'), '#ffd34a', 13, 0.8); }
    }
  }
  // Schädelbrecher: gegen Taumelnde und Betäubte · Erster Streich: der erste Treffer auf einen Unverletzten (Blutsegen, GIFT)
  const gp = g.player;
  const giftMul = (e.state === 'stagger' ? 1 + GIFT.crusher.mul * boonN(gp, 'crusher') : 1) * (e.hp >= e.maxHp ? 1 + GIFT.opener.mul * boonN(gp, 'opener') : 1);
  if (giftMul !== 1) dmg = Math.round(dmg * giftMul);
  // Trophäengürtel, Wetzstein (Händler): Champions und der Schattenbarbar nehmen mehr Schaden
  if (e.elite || e.duelist) dmg *= gp.mods.champDmg * (gp.buffs.whetstone ? SHOP_BUFF.whetstone : 1);
  // Pulshieb (Baals Traum): Hieb, Tritt oder Wirbel im Herzschlag trifft härter (der Fluchbruch eines solchen Hiebs auch; Traumfänger: noch härter)
  const pulse = (kind === 'slash' || kind === 'kick' || kind === 'whirl' || kind === 'hex') && pulseNow(g);
  if (pulse) dmg *= DREAM.pulseMul + gp.mods.pulse;
  dmg *= affixPreHit(g, e, kind);               // Affixe: Unterbrechen, Blutband, Dornenhülle, Gebieter-Ring (js/affixes.js)
  dmg *= ironcladHit(g, e, kind);               // Gepanzert (Affix): Hiebe prallen ab, ein Tritt bricht die Panzerung
  dmg = soulShare(g, e, dmg);                   // Seelenband (Affix): die Hälfte trifft den Gebundenen
  if (Dev.oneHit) dmg = Math.max(dmg, e.hp);   // Developer-Modus: Ein-Treffer-Tod
  let killed = e.takeHit(dmg, kb, dir, staggerT, kind);
  const tt = trait(e);
  if (tt && tt.onHit) tt.onHit(e, g, kind);
  affixDo(e, 'onHit', g, kind);                 // Beschwörer, Rachsüchtig, Stachelhaut
  affixPostHit(g, e, killed);                   // Taumeln nach Unterbrechung bzw. Plattenbruch, Betäubung nach der Dornenhülle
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
    pulse ? '#ff4a4a' : kind === 'hex' ? '#e0b0ff' : kind === 'whirl' || kind === 'smash' ? '#ffcf6a' : kind === 'kick' ? '#d8c8b0' : '#fff2dc',
    kind === 'slash' || kind === 'hex' || pulse ? 19 : 15, 0.7);
  if (kind === 'slash' || kind === 'kick') Deeds.on('strike', pulse);   // Ruhmestat „Im Takt des Herzens“ (nur im Albtraum)
  if (pulse) {      // rotes Aufblitzen, tiefer Schlag
    Stats.add('pulses');
    fxBurst(g, hx, hy, { n: 16, jx: 6, jy: 6, colors: ['#ff2a2a', '#ff6a5a', '#8a0a14'], angle: 0, spread: Math.PI * 2, speed: [80, 220], life: [0.15, 0.35], size: [1.5, 3], grav: 0, add: true, drag: 3, ground: false });
    fxText(g, e.x, e.y - e.h - 30, tr('fx.pulse'), '#ff6a5a', 13, 0.6);
    Sfx.pulse();
  }

  if (killed) killEnemy(g, e);
  else if (!e.dead) {
    // Fluchmal (Vesh'kar): Hieb, Seelensog und Blutbann zeichnen den Überlebenden
    if (HEX_KINDS[kind] && g.player.perk('curse')) hexMark(g, e, dir);
    // Blutung (Rhazka): jeder Krallenschnitt und der Reißwirbel lassen bluten
    if (BLEED_KINDS[kind] && g.player.perk('bleed')) bleedOn(g, e);
  }
}

/* ---------- Blutung (Rhazka, BLEED in js/config.js) ----------
   Schaden über Zeit: kein Treffer (kein Taumeln, keine Kombo, kein Pulshieb), geht durch jeden Panzer,
   stoppt die Regeneration des Moortrolls; Henkersstreich richtet auch hier hin. */
const BLEED_KINDS = { slash: true, whirl: true };
function bleedOn(g, e, t = BLEED.t + g.player.mx.bleedT) {
  if (e.dead || e.ghost) return;
  // Tiefe Wunden (Barbaren-Segen, Rhazka): jede neue Blutung legt einen Stapel auf
  if (e.bleed) { e.bleed.t = Math.max(e.bleed.t, t); if (boonN(g.player, 'r_deep')) e.bleed.n = Math.min(KIN.deep.max, e.bleed.n + 1); return; }
  e.bleed = { t, acc: 0, shown: 0, n: 1 };
  fxBurst(g, e.x, e.y - e.h * 0.6, { n: 8, jx: e.w / 3, jy: e.h / 4, colors: e.T.blood, angle: -Math.PI / 2, spread: 2.4, speed: [40, 160], life: [0.3, 0.6], size: [1, 2.4], grav: 700 });
}

function bleedTick(g, e, dt) {
  const d = e.bleed;
  d.t -= dt;
  d.acc += (BLEED.dps + g.player.mx.bleedDps) * g.player.mods.bleedDmg * (d.n || 1) * dt;   // Aderlasser (Händler)
  e.bled = true;   // Blutwitterung: er blutete, als er fiel
  e.calmT = 0; e.regen = false;   // Moortroll: keine Regeneration, solange er blutet
  if (Math.random() < dt * 10) fxBurst(g, e.x + rand(-e.w / 3, e.w / 3), e.y - e.h * rand(0.35, 0.75), { n: 1, colors: e.T.blood, angle: Math.PI / 2, spread: 0.4, speed: [10, 40], life: [0.4, 0.7], size: [1.5, 2.5], grav: 600 });
  if (d.acc >= 1) {
    const n = Math.floor(d.acc);
    d.acc -= n;
    e.hp -= n; e.hpShowT = 2.5; d.shown += n;
    Stats.add('dmgDealt', n);
    if (e.hp > 0) affixDo(e, 'onHit', g, 'bleed');   // Beschwörer, Rachsüchtig: auch die Blutung bringt ihn unter die Hälfte
    const ex = g.player.mods.execute;
    if (e.hp <= 0 || (ex > 0 && e.hp <= e.maxHp * ex)) {
      if (e.hp > 0) fxText(g, e.x, e.y - e.h - 52, tr('fx.execute'), '#ff6a4a', 15, 1.0);
      fxText(g, e.x, e.y - e.h - 10, fmtInt(d.shown), '#ff5a5a', 14, 0.7);
      e.bleed = null;
      Stats.add('bleedKills');
      killEnemy(g, e);
      // Meisterschaft (Rhazka, Grad 95): wer an der Blutung stirbt, gibt Leben
      const p = g.player;
      if (p.mx.bleedHeal > 0 && !p.dead) healPlayer(g, p.mx.bleedHeal, 10, 0.6);
      return;
    }
  }
  if (d.shown >= 3 || (d.t <= 0 && d.shown > 0)) {
    fxText(g, e.x + rand(-6, 6), e.y - e.h - 10, fmtInt(d.shown), '#ff5a5a', 13, 0.6);
    d.shown = 0;
  }
  if (d.t <= 0) { e.bleed = null; e.bled = false; }
}

// Blutung am Boss: tickt an der getroffenen Zone, solange die Zone verwundbar bleibt. Gemerkt wird ihr Schlüssel
// (part.key), sonst ihr Index in b.parts() – die Liste ändert sich mitten im Kampf (Hydraköpfe, Särge, Lanze, Fäuste)
const bossPartKey = (part, i) => (part.key !== undefined ? part.key : i);
function bossBleedOn(g, b, part) {
  if (!g.player.perk('bleed') || !b || b.dead || part.noBleed) return;
  const i = b.parts().indexOf(part);
  if (i < 0) return;
  const key = bossPartKey(part, i);
  const bt = BLEED.t + g.player.mx.bleedT;
  if (b.bleed && b.bleed.key === key) { b.bleed.t = Math.max(b.bleed.t, bt); if (boonN(g.player, 'r_deep')) b.bleed.n = Math.min(KIN.deep.max, b.bleed.n + 1); return; }
  b.bleed = { key, t: bt, acc: 0, n: 1 };
}

function bossBleedTick(g, b, dt) {
  const d = b.bleed;
  if (b.dead || b.mode !== 'fight') { b.bleed = null; return; }
  d.t -= dt;
  d.acc += (BLEED.dps + g.player.mx.bleedDps) * g.player.mods.bleedDmg * (d.n || 1) * dt;
  if (d.acc >= 3 || (d.t <= 0 && d.acc >= 1)) {   // gebündelt, damit nicht jeder Punkt einen Treffer auslöst
    const n = Math.floor(d.acc);
    d.acc -= n;
    const part = b.parts().find((q, i) => bossPartKey(q, i) === d.key);
    if (!part || part.clang || bossPartHit(g, b, part, n, 'bleed', 0) !== 'hit') { b.bleed = null; return; }
  }
  if (d.t <= 0) b.bleed = null;
}

// how: 'bolt' = vom Blitzschlag erschlagen (Umgebungs-Kill, Aschenacht), 'prop' = von einem Arena-Objekt (e.propKill, js/arena.js)
function killEnemy(g, e, how) {
  if (e.dead) return;
  const tu = trait(e);
  if (tu && tu.undying && tu.undying(e, g, how)) return;   // Letzter Ansturm (Berserker): stürmt noch einmal heran
  e.dead = true;
  e.hasToken = false;
  const mult = (e.elite ? 2 : 1) * (e.ashen ? ASH.score : 1) * (how === 'bolt' ? BOLT.score : how === 'prop' ? PROP.score : 1);
  const nAff = e.affixes ? e.affixes.length : 0;   // Champion-Affixe: +AFFIX.score je Affix
  const pts = addScore(g, e.T.score * (1 + 0.1 * absWave()) * comboMult(g) * mult + AFFIX.score * nAff);
  g.kills++;
  gainXp('kills', 1 / MASTERY.xp.kills);   // Meisterschaft
  Stats.killed(e);
  Deeds.on('kill', e);
  fxText(g, e.x, e.y - e.h - 36, '+' + fmtInt(pts), '#ffb35a', e.elite ? 24 : 18, 1.2);
  if (how === 'bolt') { fxText(g, e.x, e.y - e.h - 58, tr('fx.struckDown'), '#c8e0ff', 15, 1.2); Stats.add('boltKills'); }
  if (how === 'prop') { fxText(g, e.x, e.y - e.h - 58, tr('fx.prop.' + e.propKill), '#ffcf6a', 15, 1.2); Stats.add('propKills'); }
  if (e.wrath) Stats.add('wrathKills');   // Schwergewicht im Zorn gefällt (Ruhmestat Zornbrecher)

  // zerfällt zu Asche und Glut
  fxBurst(g, e.x, e.y - e.h / 2, {
    n: e.T.role === 'heavy' ? 46 : 28, jx: e.w / 2, jy: e.h / 2,
    colors: ['#3a3438', '#59505a', '#2a2428', '#ff7a2a', '#ffb35a'],
    angle: -Math.PI / 2, spread: 1.8, speed: [20, 110], life: [0.6, 1.4],
    size: [1.5, 3.5], grav: -60, drag: 1.2, ground: false,
  });

  addMark(g, 'blood', e.x, e.w * 0.45 + 8, e.T.blood[0]);

  Sfx.enemyDie(e.T.role === 'heavy');
  const p = g.player;
  if (p.whirl) p.whirl.kills++;
  else p.gainEnergy(ENERGY.kill);

  if (e.wraith) wraithGold(g, e);            // Goldgeist (Zwischenfall): ein Goldregen
  else if (!e.ashen && !e.noGold) dropGold(g, e);   // Aschegänger und Glockenhunde zahlen kein Gold
  const tt = trait(e);
  if (tt && tt.onDeath) tt.onDeath(e, g);   // Feuerimp zerplatzt
  affixDo(e, 'onDeath', g);                  // Rachsüchtig
  const ash0 = g.ashes.length;
  leaveRemains(g, e);                        // Aschenacht: Aschehäufchen oder Überreste (js/traits.js)
  plagueDeath(g, e, g.ashes.length > ash0 && g.ashes[g.ashes.length - 1].rise);   // Seuche: Giftlache statt Häufchen
  if (e.carrion && g.boss && g.boss.D.addDied) g.boss.D.addDied(g.boss, g, e);     // Ulgroths Geworfene: der Kadaver bleibt liegen (js/bosses.js)
  if (e.duelist) shadowSlain(g, e);          // Schattenbarbar: zusätzliche Segenswahl (js/shadow.js)
  if (e.captain) captainSlain(g, e);         // Champion-Hauptmann: Lohn, Leibwache flieht (js/captains.js)

  // Blutdurst (Blutsegen), Vampirzahn, Blutrauschtrunk: jede Tötung heilt
  // Blutrausch (Bund-Segen): ab dieser Combo heilt jede Tötung stärker (BOND.rush.heal) und gibt Wut
  // Stufe (NG_PLUS.leech): auf Hart und Albtraum und in tiefen Kreisen heilen Tötungen weniger
  const rush = boonN(p, 'b_rush') > 0 && comboMult(g) >= BOND.rush.mult;
  if (rush) p.gainEnergy(BOND.rush.energy);
  const killHeal = (p.mods.killHeal + (p.buffs.bloodlust ? BLOODLUST_HEAL : 0) + (hauntOn('moonless') ? HAUNT.moonKill : 0))   // Mondlose Nacht
    * curseV('toll') * (rush ? BOND.rush.heal : 1) * (runTier().leech || 1);   // Fluch Blutzoll
  if (killHeal > 0) healPlayer(g, killHeal, 15, 0.9);
  // Blutwitterung (Barbaren-Segen, Rhazka): die Blutung des Gefallenen springt auf die Umstehenden über
  if ((e.bleed || e.bled) && boonN(p, 'r_scent')) {
    for (const o of g.enemies) if (o !== e && !o.dead && !o.ghost && Math.abs(o.x - e.x) - o.w / 2 <= KIN.scent.reach) bleedOn(g, o);
    p.gainEnergy(KIN.scent.energy);
    g.rings.push({ x: e.x, t: 0, dur: 0.25, r: KIN.scent.reach, steel: true });
  }
  // Schnitter (Blutsegen): jede Tötung gibt Ausdauer zurück
  const reap = GIFT.reaper.stamina * boonN(p, 'reaper');
  if (reap > 0 && !p.dead && p.stamina < STAMINA.max) { p.stamina = Math.min(STAMINA.max, p.stamina + reap); p.staminaGain = 0.35; }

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
  const cy = p.y - 40, W = p.whirl ? p.whirl.cfg : p.whirlCfg, rad = W.drill ? W.radius : p.whirlRadius;
  const hitN = W.drill && p.whirl ? p.whirl.hitN : null;   // Reißwirbel: jeder Gegner höchstens DRILL.perFoe-mal
  let any = false;
  for (const e of g.enemies) {
    if (e.dead || e.ghost) continue;
    const dx = e.x - p.x, dy = (e.y - e.h / 2) - cy;
    if (Math.abs(dx) - e.w / 2 > rad || Math.abs(dy) > rad) continue;
    if (hitN) {
      if ((hitN.get(e) || 0) >= DRILL.perFoe) continue;
      hitN.set(e, (hitN.get(e) || 0) + 1);
    }
    // Schildwall der Geisterlegionäre: Klingensturm, Mühlenrunden, Seelensog und Reißwirbel trennen ihn nicht
    // (erst der Endschlag der Schlachtmühle, ein Erdspalter, Riposte oder Schildspalter) – der Treffer selbst sitzt
    if (e.T.shield && !(e.walled && !e.walled.dead)) e.shieldBroken = Math.max(e.shieldBroken, 1.5);
    hitEnemy(g, e, p.whirlDmg, W.kb, dx >= 0 ? 1 : -1, 'whirl', 0.35);
    if (boonN(p, 'k_gale')) p.smashCd = Math.max(0, p.smashCd - KIN.gale.cut);   // Sturmschritt (Barbaren-Segen, Korvan)
    // Seelensog (Vesh'kar): zieht den Getroffenen bis an seinen Rand heran – Rückstoß klingt mit 8/s ab
    if (W.pull && !e.dead && !e.bounty && !e.duelist) {
      const go = Math.max(0, Math.abs(dx) - (e.w + p.w) / 2 - VORTEX.gap);
      e.kbVx = -(dx >= 0 ? 1 : -1) * go * 8;
      fxBurst(g, e.x, e.y - e.h * 0.5, { n: 5, jx: e.w / 3, jy: e.h / 3, colors: ['#d8b0ff', '#9a5ae0', '#ffffff'], angle: dx >= 0 ? Math.PI : 0, spread: 0.6, speed: [120, 260], life: [0.2, 0.4], size: [1, 2], grav: 0, add: true, drag: 2, ground: false });
    }
    any = true;
  }
  if (g.boss && bossWhirl(g, p)) {
    any = true;
    if (boonN(p, 'k_gale')) p.smashCd = Math.max(0, p.smashCd - KIN.gale.cut);   // Sturmschritt auch am Boss
  }
  // Schlachtmühle: die Axt reißt am Rand ihrer Reichweite den Boden auf
  if (W.style === 'mill') {
    for (const s of [-1, 1]) fxBurst(g, p.x + s * rad, GROUND_Y, { n: 7, jx: 12, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#ffb35a'], angle: -Math.PI / 2, spread: 0.9, speed: [60, 200], life: [0.25, 0.5], size: [1.5, 3], grav: 700 });
    addShake(g, 4);
  }
  if (any) {
    g.hitstop = Math.max(g.hitstop, W.drill ? 0.02 : 0.035);
    addShake(g, W.style === 'mill' ? 8 : 6);
    if (W.pull) Sfx.vortexHit(); else if (W.drill) Sfx.clawHit(1); else Sfx.hit();
  }
}

/* Reißwirbel (Rhazka): jeden Schritt vor der Bewegung – prallt an Arenawand, stehender Säule, einem Stürmenden oder
   einem gehobenen Schild vor ihr ab und dreht dort aus; löscht Aschehäufchen und stößt Fässer und Säulen an. */
function drillStep(g, p, w) {
  if (w.stop) return;
  const d = w.dir, front = p.x + d * (p.w / 2 + 6);
  let why = null;
  if ((d > 0 && p.x >= Arena.r - 31) || (d < 0 && p.x <= Arena.l + 31)) why = 'wall';
  for (const e of g.enemies) {
    if (why || e.dead || e.ghost) continue;
    if (Math.abs(e.x - front) > e.w / 2 + 4 || (e.x - p.x) * d < 0) continue;
    if (e.state === 'charge' || (e.T.shield && e.shieldUp(p))) why = 'foe';
  }
  const box = { x: d > 0 ? p.x : p.x - p.w / 2 - 30, y: p.y - 80, w: p.w / 2 + 30, h: 80 };
  if (!why && g.props.some((o) => !o.dead && ((o.id === 'column' && o.state === 'stand') || o.id === 'catapult' || o.id === 'mirror' || o.id === 'bell') && Math.abs(o.x - front) < propW(o) / 2 + 4)) why = 'column';   // Säule, Katapult, Runenspiegel, Glockenstuhl (läutet dabei)
  if (!why && barrierAt(g, front)) why = 'column';   // Barrikade des Pestbüttels
  // Boss-Zonen: Stein (clang) und Vharogs Knochenschild von vorn (wall) halten den Bohrer auf
  if (!why && g.boss && g.boss.mode === 'fight') {
    for (const part of g.boss.parts()) {
      if (part.y + part.h < p.y - 80 || part.y > p.y || front < part.x - 4 || front > part.x + part.w + 4) continue;
      if (part.clang || (part.wall && part.wall(g))) { if (part.drill) part.drill(g); why = 'foe'; break; }   // Azhuls Sargdeckel schlägt dabei zu
    }
  }
  if (g.props.length) propKick(g, box, d, w);       // Säule fällt (zählt als Tritt), Fass rollt voraus
  if (g.ashes.length) douseAshes(g, p.x - 30, p.x + 30);
  if (!why) return;
  w.stop = true;
  fxSparks(g, front, p.y - 46, -d, ['#ffffff', '#a8d8ff', '#6a8ab8'], 14);
  Sfx.clang();
  addShake(g, 4);
  if (why === 'foe') fxText(g, front, p.y - 120, tr('fx.drillStopped'), '#a8d8ff', 13, 0.8);
}

// Endschlag der Schlachtmühle (Grakhul): die Axt fährt zum Abschluss herab, wirft alles ringsum um
function whirlFinisher(g, p) {
  const F = p.whirl.cfg.finisher, cy = p.y - 40, rad = p.whirlRadius;
  const dmg = Math.round((F.dmg + p.mx.finisher) * p.mods.whirlDmg * p.mods.finisherDmg * p.mx.ws * p.outMul);   // Spaltkeil (Händler)
  let n = 0;
  const struck = new Set();
  for (const e of g.enemies) {
    if (e.dead || e.ghost) continue;
    const dx = e.x - p.x, dy = (e.y - e.h / 2) - cy;
    if (Math.abs(dx) - e.w / 2 > rad || Math.abs(dy) > rad) continue;
    const dir = dx >= 0 ? 1 : -1;
    if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 2.6);
    hitEnemy(g, e, dmg, F.kb, dir, 'whirl', F.stagger);
    struck.add(e);
    n++;
  }
  // Nachbeben (Barbaren-Segen, Grakhul): der Endschlag schickt die Schockwelle des Erdrisses aus – wen er traf, den trifft sie nicht noch einmal
  if (boonN(p, 'g_after')) {
    const R = p.smashCfg.rift || heroSmash('axe').rift;
    g.hazards.push({ kind: 'rift', x: p.x, t: 0, front: rad, reach: Math.max(rad + 60, (R.reach + p.mx.riftReach) * p.mods.smashRadius), speed: R.speed, stun: R.stun, hit: struck, dmg: p.smashDmg });
    Sfx.rift();
  }
  if (g.boss && bossWhirl(g, p, dmg)) n++;
  g.rings.push({ x: p.x, t: 0, dur: 0.3, r: rad });
  addMark(g, 'crack', p.x + p.facing * 40, 40);
  g.hitstop = Math.max(g.hitstop, n ? 0.09 : 0.04);
  addShake(g, n ? 12 : 8);
  Sfx.smash();
  Sfx.smashGrunt(p.def.voice);
  fxBurst(g, p.x + p.facing * 40, GROUND_Y, { n: 26, jx: 40, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#ffb35a'], angle: -Math.PI / 2, spread: 1.6, speed: [80, 280], life: [0.3, 0.7], size: [1.5, 3.2], grav: 800 });
  fxText(g, p.x, p.y - 124, tr(boonN(p, 'g_after') ? 'fx.aftershock' : 'fx.millSlam'), '#ffcf6a', 16, 0.9);
}

// Erdspalter: Aufprall nach dem Sturz – betäubt alles ringsum, durchschlägt Panzer, Schild und Ausweichen
// (Sturzklinge: kleiner und kürzer; Erdriss: danach läuft eine Schockwelle über den Boden, siehe riftUpdate)
function smashImpact(g, p) {
  let n = 0;
  const S = p.smashCfg;
  const rad = S.radius * p.mods.smashRadius;   // Erdgrollen (Blutsegen) vergrößert die Reichweite
  const hit = new Set();
  // Raubvogelsturz (Rhazka): wer genau am Landepunkt steht, wird aufgespießt
  let impaled = null;
  if (S.dive) {
    let best = DIVE.reach;
    for (const e of g.enemies) {
      if (e.dead || e.ghost || e.fly) continue;
      const d = Math.abs(e.x - p.x) - e.w / 2;
      if (d <= best) { best = d; impaled = e; }
    }
  }
  for (const e of g.enemies) {
    if (e.dead || e.ghost || e.fly) continue;     // fliegende Harpyie: der Erdspalter trifft nur am Boden
    const dx = e.x - p.x;
    if (Math.abs(dx) - e.w / 2 > rad) continue;
    hit.add(e);
    if (e === impaled) impale(g, p, e, dx >= 0 ? 1 : -1);
    else smashHitEnemy(g, p, e, dx >= 0 ? 1 : -1, S.stun + p.mx.smashStun, S.kb);
    n++;
  }
  Deeds.on('smash', n);   // Ruhmestat „Erdbeben“
  // Erdriss: die Welle trifft Boss-Zonen auf ihrer ganzen Länge
  let reach = S.rift ? Math.max(rad, (S.rift.reach + p.mx.riftReach) * p.mods.smashRadius) : rad;
  // über eine Eisfläche läuft die Schockwelle doppelt so weit: jede Eisstrecke in Reichweite zählt noch einmal
  if (S.rift && g.props.length) {
    let more = 0;
    for (const o of g.props) {
      if (o.dead || o.id !== 'ice') continue;
      const hw = PROP.ice.w / 2, lo = Math.max(o.x - hw, p.x - reach), hi = Math.min(o.x + hw, p.x + reach);
      if (hi > lo) more = Math.max(more, hi - lo);
    }
    reach += more;
  }
  if (g.boss && bossSmash(g, p, reach)) { p.gainEnergy(SMASH.energy); n++; }
  if (n && boonN(p, 'b_bolt')) p.gainEnergy(BOND.bolt.energy * n);   // Donnerkeil (Bund-Segen): Wut je Getroffenem
  if (S.rift) {
    g.hazards.push({ kind: 'rift', x: p.x, t: 0, front: rad, reach, speed: S.rift.speed, stun: S.rift.stun, hit, dmg: p.smashDmg });
    Sfx.rift();
  }
  // Blutbann (Vesh'kar): ein Bannkreis bleibt liegen und hält die Gegner darin nieder (traits.js, updateHazards)
  if (S.ward) {
    g.hazards = g.hazards.filter((h) => h.kind !== 'ward');   // nie zwei Kreise übereinander
    // Glutkrater (Blutsegen): der Bannkreis brennt in voller Breite und zündet Fässer (statt des gewöhnlichen Kraters)
    const master = boonN(p, 'v_ward') > 0;   // Bannmeister (Barbaren-Segen): der Kreis liegt länger und zeichnet
    g.hazards.push({ kind: 'ward', x: p.x, t: 0, life: (master ? KIN.ward.life : WARD.life) + p.mx.wardLife, w: rad, burn: !!p.mods.magma, markT: master ? KIN.ward.every : 0 });
    Stats.add('wards');
    Sfx.ward();
  }
  douseAshes(g, p.x - rad, p.x + rad);       // Aschenacht: der Aufprall löscht Aschehäufchen ringsum
  breakBarricades(g, p.x - rad, p.x + rad, 2); // Barrikaden des Pestbüttels zerbersten
  disperseMiasma(g, p.x, rad);               // Miasma des Pestdoktors verweht
  // Arena-Objekte: Säulen stürzen, Fässer rollen davon – beim Raubvogelsturz in Sturzrichtung
  propSmash(g, p, rad, S.dive && p.smash ? Math.sign(p.smash.vx || p.facing) || p.facing : 0);
  p.smashCd = p.smashCdMax;
  if (p.huntReset) {
    p.huntReset = false; p.smashCd = 0;
    fxText(g, p.x, p.y - 146, tr('fx.huntReset'), '#ff6a5a', 15, 1.0);
  }
  p.invuln = Math.max(p.invuln, SMASH.invuln);
  g.rings.push({ x: p.x, t: 0, dur: 0.35, r: rad, hex: !!S.ward, steel: !!S.dive });
  addMark(g, 'crack', p.x, rad * 0.5);
  addShock(g, p.x);
  // Glutkrater (seltener Blutsegen): brennender Boden an der Aufschlagstelle
  if (p.mods.magma && !S.ward) {
    g.hazards.push({ kind: 'crater', x: p.x, t: 0, life: CRATER.life });
    Sfx.burn();
  }
  g.hitstop = Math.max(g.hitstop, n ? 0.08 : 0.04);
  addShake(g, n ? 11 : 7);
  Sfx.smash();
  Sfx.smashGrunt(p.def.voice);
  fxBurst(g, p.x, GROUND_Y, { n: 34, jx: 50, colors: ['#5a4a3a', '#7a6a50', '#3a3040', '#9a8a70'], angle: -Math.PI / 2, spread: 1.6, speed: [80, 320], life: [0.35, 0.8], size: [1.5, 3.5], grav: 900 });
  fxBurst(g, p.x, GROUND_Y - 4, { n: 18, jx: 30, colors: S.ward ? ['#f0d0ff', '#b060ff', '#ff3a5a'] : S.dive ? ['#ffffff', '#a8d8ff', '#ff4a3a'] : ['#ffe6b0', '#ffb35a', '#ff7a2a'], angle: -Math.PI / 2, spread: 2.6, speed: [120, 380], life: [0.15, 0.35], size: [1, 2.2], grav: 300, add: true, drag: 3 });
  if (n >= 3) {
    addScore(g, 100);
    fxText(g, p.x, p.y - 130, tr('fx.smashMulti'), '#ffd34a', 18, 1.3);
  }
}

// Erdspalter-Betäubung: Champions × SMASH.eliteStun, Schwergewichte × Stufe (NG_PLUS.stunCut) – beides zusammen möglich
const smashStunMul = (e) => (e.elite ? SMASH.eliteStun : 1) * (e.T.role === 'heavy' ? runTier().stunCut : 1);

// Aufspießen (Raubvogelsturz): mehrfacher Erdspalter-Schaden, lange Betäubung, Blutung; kein Rückstoß – sie steht auf ihm
function impale(g, p, e, dir) {
  if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 2.6);
  Stats.add('impales');
  hitEnemy(g, e, p.smashDmg * (DIVE.impale + p.mx.impale), 0, dir, 'smash', 0.25);
  fxText(g, e.x, e.y - e.h - 40, tr('fx.impaled'), '#ff6a5a', 18, 1.1);
  fxBurst(g, e.x, e.y - e.h * 0.5, { n: 26, jx: e.w / 3, jy: e.h / 4, colors: e.T.blood, angle: -Math.PI / 2, spread: 1.6, speed: [120, 360], life: [0.35, 0.8], size: [1.5, 3.5], grav: 900 });
  Sfx.impale();
  if (e.dead && boonN(p, 'r_hunt')) p.huntReset = true;   // Hetzjagd (Barbaren-Segen): der Sturz ist sofort wieder bereit
  if (!e.dead) {
    e.stun((DIVE.stun + p.mx.diveStun) * smashStunMul(e));
    if (p.perk('bleed')) bleedOn(g, e);
  }
  p.gainEnergy(SMASH.energy);
}

// ein Gegner im Erdspalter (Aufprall oder Erdriss-Welle): Schaden, Betäubung, Rückstoß, Wut
function smashHitEnemy(g, p, e, dir, stun, kb) {
  if (e.T.shield) e.shieldBroken = Math.max(e.shieldBroken, 2.6);
  hitEnemy(g, e, p.smashDmg, kb, dir, 'smash', 0.25);
  if (!e.dead) {
    e.stun(stun * smashStunMul(e));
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

  // Kettenpanzer, Steinhautsalbe, Wolfspelzmantel (gegen Geschosse) … und Meisterschaft
  amount = Math.max(1, Math.round(amount * p.mods.dmgTaken * p.mx.taken * (p.buffs.stoneskin ? SHOP_BUFF.stoneskin : 1) * (opts.shot ? p.mods.shotTaken : 1)));
  // Todesursache für die Statistik: Gegnerart des Angreifers bzw. seines Geschosses / seiner Falle
  const foe = opts.src || (opts.attacker instanceof Enemy ? opts.attacker.type : null);
  if (foe) g.lastFoe = foe;
  p.calmT = 0;
  const fromDir = srcX >= p.x ? 1 : -1;
  const frontal = fromDir === p.facing;
  const hx = p.x + p.facing * 22, hy = p.y - 50;
  let guardBroken = false;

  if (p.blocking && frontal && !opts.unblockable) {
    if (p.blockTime <= PLAYER.perfectWindow + p.mods.perfectWindow + p.mx.perfectWin) {
      // perfekter Block: kein Schaden, Energie, Gegner taumelt
      Sfx.perfectBlock();
      fxText(g, p.x, p.y - 110, tr('fx.perfect'), '#ffffff', 20, 0.9);
      fxSparks(g, hx, hy, p.facing, ['#ffffff', '#dfe8ff', '#a8c4ff'], 18);
      p.gainEnergy(ENERGY.perfectBlock);
      p.perfectFlash = 0.3;
      if (p.perk('riposte')) p.riposteT = RIPOSTE.window + p.mx.riposteWin;   // Korvan: der nächste Hieb ist eine Riposte
      // gibt eine Ausdauer-Ladung zurück (Ausdauerleiste blinkt grün)
      // Vergeltung (Blutsegen): mehr Wut und Ausdauer je perfektem Block
      const rep = boonN(p, 'reprisal');
      if (rep > 0) p.gainEnergy(GIFT.reprisal.energy * rep);
      if (p.stamina < STAMINA.max) {
        p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.cost * (STAMINA.perfectBack + p.mx.perfectBack) + GIFT.reprisal.stamina * rep);
        p.staminaGain = 0.35;
      }
      addScore(g, 25);
      g.perfectBlocks++;
      Stats.add('perfect');
      Deeds.on('perfect');   // Ruhmestat „Eiserne Wand“
      g.hitstop = Math.max(g.hitstop, 0.06);
      addShake(g, 3);
      if (opts.attacker && !opts.attacker.dead) opts.attacker.stagger(SHIELD_BASH.base + SHIELD_BASH.stagger * p.mods.shieldBash);   // Schildbuckel (Händler): länger
      if (opts.attacker instanceof Enemy) affixDo(opts.attacker, 'onPerfect', g);   // Flink: Hechtsprung abgefangen
      // Eherner Konter (Bund-Segen): der perfekte Block lässt alle ringsum taumeln
      if (boonN(p, 'b_counter')) {
        for (const e of g.enemies) {
          if (e.dead || e.ghost || e === opts.attacker || Math.abs(e.x - p.x) - e.w / 2 > BOND.counter.reach + p.w / 2) continue;
          e.stagger(BOND.counter.stagger);
          e.kbVx = (e.x >= p.x ? 1 : -1) * 160 * e.T.kbResist;
        }
        g.rings.push({ x: p.x, t: 0, dur: 0.25, r: BOND.counter.reach, steel: true });
      }
      return 'perfect';
    }
    if (p.spendStamina(STAMINA.cost * p.mods.blockCost)) {
      const chip = Math.max(1, Math.round(amount * (1 - PLAYER.blockReduce) * Math.max(BOON_FLOOR.block, p.mods.blockChip * p.mx.blockChip)));   // Meisterschaft: nie unter die Untergrenze der Segen
      Stats.add('blocks');
      Stats.hurt(Math.min(chip, p.hp));   // nur echter Lebensverlust zählt
      p.hp -= chip;
      p.blockFlash = 0.18;
      Sfx.block();
      fxSparks(g, hx, hy, p.facing, ['#b8cfff', '#ffffff', '#7f9fd8'], 9);
      fxText(g, p.x, p.y - 100, tr('fx.block', { n: fmtInt(chip) }), '#9fb4d8', 13, 0.7);
      addShake(g, 2);
      thornsBack(g, opts.attacker, chip);
      if (opts.attacker instanceof Enemy) affixDo(opts.attacker, 'onBlocked', g, chip);   // Vampirisch: heilt auch am Restschaden
      hauntThirst(g, opts.attacker || opts.shooter, chip);   // Blutdurst (Heimsuchung)
      // Schildbuckel (Händler): der Block stößt den Angreifer zurück
      if (p.mods.shieldBash > 0 && opts.attacker instanceof Enemy && !opts.attacker.dead) opts.attacker.kbVx = fromDir * SHIELD_BASH.push * p.mods.shieldBash * opts.attacker.T.kbResist;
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

  // Blutschild (Blutsegen): schluckt den vollen Treffer – wie ausgewichen, die Welle bleibt makellos
  if (p.aegis > 0) {
    p.aegis--;
    p.invuln = PLAYER.invuln;
    p.aegisFlash = 0.4;
    Sfx.shieldBreak();
    fxText(g, p.x, p.y - 124, tr('fx.aegis'), '#ff8a7a', 15, 1.0);
    fxBurst(g, p.x, p.y - 50, { n: 20, jx: 16, jy: 40, colors: ['#ff3a3a', '#ff8a7a', '#8a0a14', '#ffd0c0'], spread: Math.PI * 2, speed: [80, 240], life: [0.25, 0.55], size: [1.5, 3], grav: 0, add: true, drag: 3, ground: false });
    addShake(g, 4);
    return 'ignored';
  }
  // Knochenamulett (Händler): wehrt in jeder Welle und jedem Bosskampf den ersten vollen Treffer ab (blowWarhorn setzt zurück)
  if (p.buffs.bonecharm && !p.charmUsed) {
    p.charmUsed = true;
    p.invuln = PLAYER.invuln;
    Sfx.shieldBreak();
    fxText(g, p.x, p.y - 124, tr('fx.bonecharm'), '#e8e0c8', 15, 1.0);
    fxBurst(g, p.x, p.y - 50, { n: 16, jx: 16, jy: 40, colors: ['#e8e0c8', '#a89e88', '#ffffff'], spread: Math.PI * 2, speed: [60, 200], life: [0.25, 0.5], size: [1.5, 2.6], grav: 300 });
    addShake(g, 4);
    return 'ignored';
  }

  // voller Treffer – Eiserner Wille (Grakhul): im Ausholen oder Treffen des Hiebs bricht er nicht ab
  const pa = p.attack;
  // (nicht gegen einen Lanzenangriff: opts.interrupt unterbricht jeden Hieb)
  const iron = !opts.interrupt && !!pa && pa.type === 'slash' && pa.t < pa.cfg.windup + pa.cfg.active && p.perk('ironWill');
  const wall = iron && boonN(p, 'g_wall') > 0;   // Unaufhaltsam (Barbaren-Segen, Grakhul): dämpft stärker und gibt Wut
  // Eisenwille-Gurt (Händler) und Narbe dämpfen weiter – die Untergrenze gilt danach (wie beim Block)
  if (iron) amount = Math.max(1, Math.round(amount * Math.max(IRONWILL.floor, ((wall ? KIN.wall.mul : IRONWILL.mul) - p.mods.ironCut) * p.mx.ironMul)));
  if (wall) p.gainEnergy(KIN.wall.energy);
  // eingefroren (Frost): der Treffer sprengt das Eis und trifft härter
  if (p.frost && p.frost.frozenT > 0) {
    amount = Math.max(1, Math.round(amount * FROST.shatter));
    p.frost = null;
    fxText(g, p.x, p.y - 140, tr('fx.iceShatter'), '#e8f6ff', 15, 0.9);
    fxBurst(g, p.x, p.y - 50, { n: 22, jx: 14, jy: 40, colors: ['#ffffff', '#c8ecff', '#7ac0f0'], spread: Math.PI * 2, speed: [80, 260], life: [0.3, 0.6], size: [1.5, 3], grav: 600 });
    Sfx.iceBreak();
  }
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
  hauntThirst(g, opts.attacker || opts.shooter, amount);   // Blutdurst (Heimsuchung)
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
  // Blutrhythmus (Blutsegen): ein Teil der Kombo übersteht den vollen Treffer
  // Kriegerzopf (Händler): dasselbe, zusammen höchstens bis zur Obergrenze
  g.comboHits = Math.floor(g.comboHits * Math.min(GIFT.tempo.cap, GIFT.tempo.keep * boonN(p, 'tempo') + p.mods.comboKeep));
  g.reliefT = tierAI().relief;   // Angriffsdirektor: kurz ein Angreifer weniger
  g.waveDamaged = true;
  Deeds.on('hurt', opts.attacker);   // Ruhmestaten: Unberührt, Klinge gegen Gott, Schatten …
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

// Kälte am Barbaren (Affix Eisig): t s lang um den Anteil k langsamer; die stärkere gewinnt, die längere Dauer bleibt
function chillPlayer(g, k, t) {
  const p = g.player;
  if (p.dead || Dev.god) return false;
  if (p.buffs.ward) { wardOff(g); return false; }
  t *= p.mods.dotTaken;
  if (!p.chill) fxText(g, p.x, p.y - 124, tr('fx.chilled'), '#a8d8ff', 13, 0.8);
  p.chill = { k: Math.max(k, p.chill ? p.chill.k : 0), t: Math.max(t, p.chill ? p.chill.t : 0) };
  return true;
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
// drink = Heiltrank: wirkt auch unter dem Eid des Durstes (js/vows.js), der jede andere Heilung sperrt
function healPlayer(g, amount, size = 15, life = 1.0, drink = false) {
  if (!drink && vowDry()) return 0;
  const p = g.player;
  const n = Math.min(Math.round(amount * healMul(p)), p.maxHp - p.hp);   // Fäulnis: halbe Heilung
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
    frac = REVIVE.undying; label = 'fx.undying'; Stats.add('undying'); colors = ['#ffd34a', '#ff7a2a', '#ffffff'];
  } else if (p.phoenix > 0) {
    p.phoenix--;
    frac = REVIVE.phoenix; label = 'fx.phoenix'; Stats.add('phoenix'); colors = ['#ff9a3a', '#ff4a1a', '#ffe080'];
  } else return false;
  p.hp = Math.round(p.maxHp * frac);
  p.invuln = 1.5;
  g.hitstop = Math.max(g.hitstop, 0.12);
  g.hurtFlash = 0.8;
  addShake(g, 14);
  fxText(g, p.x, p.y - 136, tr(label), '#ffd34a', 22, 1.8);
  fxBurst(g, p.x, p.y - 40, { n: 40, jx: 20, jy: 40, colors, angle: -Math.PI / 2, spread: 2.4, speed: [60, 260], life: [0.5, 1.1], size: [1.5, 3], grav: -60, add: true, ground: false });
  Sfx.boon();
  bark('revive');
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
  Deeds.on('death');   // Todesursache (Geheimnisse: Funkenflug, Eigenes Pulver)
  addShake(g, 12);
  Sfx.gameOver();
}
