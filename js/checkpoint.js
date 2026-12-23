'use strict';

/* =========================================================
   Runenstein (Checkpoint)
   Nach jedem Boss – sobald Händler und Tor erscheinen – und beim Beginn eines New Game+
   wird der Lauf gesichert. Jeder Runenstein trägt zwei Ladungen:
     quit  – einmal fortsetzen nach dem Beenden (Speichern & Beenden im Pausemenü
             oder einfach Browser schließen) – Hauptmenü „Fortsetzen“
     death – einmal weiterkämpfen nach dem Tod – Game Over (oder Hauptmenü, falls der
             Game-Over-Bildschirm verlassen wurde)
   Der nächste Boss setzt einen frischen Runenstein mit beiden Ladungen.
   Fortgesetzt wird immer in der Händler-/Tor-Phase des gesicherten Abschnitts.
   Testläufe (?wave=…, ?boss=… usw.) sichern nichts.
   Der Endlose Abstieg hat einen eigenen Runenstein (CHECKPOINT_KEY + '.endless'), auch nach Baal; beide
   überschreiben einander nicht. Ohne Angabe gilt der Modus des laufenden Laufs (g.mode).
   ========================================================= */

const CHECKPOINT_KEY = 'baalbarian.checkpoint';
const CHECKPOINT_ENDLESS_KEY = CHECKPOINT_KEY + '.endless';
// durchgehende Welle eines Runensteins (Endloser Abstieg: Kreise mitgezählt)
const checkpointWave = (s) => (s.mode === 'endless' ? (s.circle - 1) * LAST_WAVE + s.wave : s.wave);
const checkpointKey = (mode) => ((mode || g.mode) === 'endless' ? CHECKPOINT_ENDLESS_KEY : CHECKPOINT_KEY);

const Checkpoint = {
  // Stand des laufenden Laufs schreiben; fresh = neuer Runenstein mit beiden Ladungen,
  // sonst (Speichern & Beenden) bleiben die Ladungen des bisherigen erhalten
  write(fresh) {
    if (g.practice) return false;
    const p = g.player;
    const old = fresh ? null : this.load();
    const keep = old && old.runId === g.runId ? old : null;
    Store.set(checkpointKey(), {
      usedQuit: keep ? keep.usedQuit : false,
      usedDeath: keep ? keep.usedDeath : false,
      fallen: false,
      hero: heroId(p.hero), ng: g.ng, clears: g.clears,
      score: g.score, wave: g.wave, kills: g.kills, bestMult: g.bestMult, perfectBlocks: g.perfectBlocks,
      runId: g.runId, runName: g.runName, runTime: g.runTime,
      bossesSlain: g.bossesSlain.map((b) => ({ id: b.id, time: b.time })),
      runBosses: g.runBosses.map((b) => ({ id: b.id, time: b.time, ng: b.ng })),
      gold: g.gold, eventBag: g.eventBag.slice(), eventWave: g.eventWave,
      ngStart: g.wave === 0, biome: g.biome,
      mods: JSON.parse(JSON.stringify(p.mods)), maxHp: p.maxHp, hp: p.hp, gear: { ...p.gear },
      potions: p.potions, phoenix: p.phoenix, dice: p.dice, buffs: { ...p.buffs },
      // Meisterschaft: eingefrorener Grad, Lebensbonus, EP des Laufs (gesamt, je Quelle) und neue Reiche
      mxLv: g.mxLv, mxHp: p.mx.hp, xpRun: g.xpRun, xpLog: { ...g.xpLog }, xpRealms: g.xpRealms.slice(),
      bought: g.merchant ? { ...g.merchant.bought } : {},
      // Auslage des Händlers (ab v0.8.9) und ob im Laden schon gewürfelt wurde
      stock: g.merchant && g.merchant.stock ? JSON.parse(JSON.stringify(g.merchant.stock)) : null,
      shopRerolled: !!(g.merchant && g.merchant.rerolled),
      // Reichsfolge (Pfad + vorläufige Plätze), offenes Portal-Angebot samt Trugportal und Würfel, besuchte Reiche;
      // Baals Traum: fremde Seelen
      realms: g.realmOrder ? g.realmOrder.slice() : null, souls: g.soulSwap ? { ...g.soulSwap } : null,
      offer: g.offer ? JSON.parse(JSON.stringify(g.offer)) : null,
      visited: { ...g.visited }, visitSeq: g.visitSeq,
      // Schattentribunal: in diesem Durchgang schon gekommen (Blutadel, ab v0.9.4)
      tribunal: !!g.tribunalDone,
      // Ruhmestaten: Laufzustand (Geizkragen, Asket, Ketten …), ab v0.8.14
      deeds: Deeds.saveRun(),
      // Endloser Abstieg: Kreis und ob Händler und Tor schon in den nächsten Kreis führen
      mode: g.mode === 'endless' ? 'endless' : 'arena', circle: g.circle, circleGate: !!g.circleGate,
      gameVersion: GAME_VERSION, bal: BALANCE_REV, date: new Date().toISOString(),
    });
    return true;
  },

  // gesicherten Stand lesen und bereinigen; ungültig → null
  load(mode) {
    const s = Store.get(checkpointKey(mode), null);
    if (!s || typeof s !== 'object') return null;
    const kit = cleanKit(s);
    if (!kit || typeof s.runId !== 'string' || !s.runId) return null;
    const num = (v, lo, def) => (Number.isFinite(v) && v >= lo ? v : def);
    const flags = (o, ids) => {
      const out = {};
      if (o && typeof o === 'object') for (const id of ids) if (o[id] === true) out[id] = true;
      return out;
    };
    const ng = Math.floor(num(s.ng, 0, 0));
    if (ng > NG_MAX) return null;
    const realms = validRealms(s.realms) ? s.realms.slice() : RUN_ORDER.slice();
    let visited = validVisited(s.visited), visitSeq = Math.floor(num(s.visitSeq, 0, 0));
    // ältere Runensteine (vor v0.7.2) kennen kein visited: die Reiche des alten Pfads bis zur aktuellen Welle gelten als besucht
    if (!s.visited || typeof s.visited !== 'object') {
      const wave = clamp(Math.floor(num(s.wave, 0, 0)), 0, LAST_WAVE), upto = clamp(Math.ceil(Math.max(1, wave) / 5) - 1, 0, realms.length - 1);
      visited = {}; visitSeq = 0;
      for (const id of realms.slice(0, upto + 1)) if (MID_REALMS.includes(id)) visited[id] = ++visitSeq;
    }
    return {
      usedQuit: s.usedQuit === true, usedDeath: s.usedDeath === true, fallen: s.fallen === true,
      hero: heroId(s.hero), ng, clears: clamp(Math.floor(num(s.clears, 0, ng)), 0, NG_MAX + 1),
      score: Math.floor(num(s.score, 0, 0)), wave: clamp(Math.floor(num(s.wave, 0, 0)), 0, LAST_WAVE),
      kills: Math.floor(num(s.kills, 0, 0)), bestMult: num(s.bestMult, 1, 1), perfectBlocks: Math.floor(num(s.perfectBlocks, 0, 0)),
      runId: s.runId, runName: typeof s.runName === 'string' ? Scores.sanitizeName(s.runName) : null, runTime: num(s.runTime, 0, 0),
      bossesSlain: Array.isArray(s.bossesSlain)
        ? s.bossesSlain.filter((b) => b && BOSS_IDS.includes(b.id)).map((b) => ({ id: b.id, time: num(b.time, 0, 0) })) : [],
      // Bossparade des ganzen Laufs (ab v0.7.9); älterer Runenstein: die Bosse dieses Durchgangs
      runBosses: Array.isArray(s.runBosses)
        ? s.runBosses.filter((b) => b && BOSS_IDS.includes(b.id)).map((b) => ({ id: b.id, time: num(b.time, 0, 0), ng: clamp(Math.floor(num(b.ng, 0, 0)), 0, ng) }))
        : Array.isArray(s.bossesSlain) ? s.bossesSlain.filter((b) => b && BOSS_IDS.includes(b.id)).map((b) => ({ id: b.id, time: num(b.time, 0, 0), ng })) : [],
      eventBag: Array.isArray(s.eventBag) ? s.eventBag.filter((id) => typeof id === 'string' && WAVE_EVENTS[id]) : [],
      eventWave: Math.floor(num(s.eventWave, 0, 0)),
      ngStart: s.ngStart === true, biome: BIOME[s.biome] ? s.biome : 'ruins',
      ...kit,
      hp: num(s.hp, 1, kit.maxHp),
      buffs: flags(s.buffs, SHOP_IDS), bought: flags(s.bought, SHOP_IDS),
      // ältere Runensteine ohne Auslage: der Händler legt beim Fortsetzen neu aus
      stock: Shop.cleanStock(s.stock), shopRerolled: s.shopRerolled === true,
      // ältere Runensteine: ohne Reichsfolge die gewohnte (der Pfad bis hierher war ohnehin fest)
      realms, souls: validSouls(s.souls),
      offer: validOffer(s.offer), visited, visitSeq, tribunal: s.tribunal === true,
      // Meisterschaft (ab v0.8.0); ältere Runensteine: Grad 1, keine Lauf-EP
      mxLv: clamp(Math.floor(num(s.mxLv, 1, 1)), 1, MASTERY.maxRank), xpRun: num(s.xpRun, 0, 0),
      xpLog: validXpLog(s.xpLog), xpRealms: Array.isArray(s.xpRealms) ? [...new Set(s.xpRealms.filter((id) => typeof id === 'string' && BIOME[id]))] : [],
      // Ruhmestaten (ab v0.8.14; bereinigt in Deeds.resume) – älterer Runenstein: keiner
      deeds: s.deeds && typeof s.deeds === 'object' ? s.deeds : null,
      mode: s.mode === 'endless' ? 'endless' : 'arena',
      circle: clamp(Math.floor(num(s.circle, 1, 1)), 1, 999), circleGate: s.circleGate === true,
    };
  },

  save(s, mode) {
    if (s.usedQuit && s.usedDeath) Store.set(checkpointKey(mode), null);
    else Store.set(checkpointKey(mode), s);
  },

  // Ladung für „Fortsetzen“ im Hauptmenü (Blutarena) bzw. „Abstieg fortsetzen“ (mode 'endless'):
  // nach einem Tod die Tod-Ladung, sonst die Beenden-Ladung
  charge(mode = 'arena') {
    const s = this.load(mode);
    if (!s) return null;
    if (s.fallen) return s.usedDeath ? null : 'death';
    return s.usedQuit ? null : 'quit';
  },

  // Game Over: Runenstein dieses Laufs mit freier Tod-Ladung
  deathFor(runId) {
    const s = this.load();
    return s && s.runId === runId && !s.usedDeath ? s : null;
  },

  // Speichern & Beenden ist noch möglich (Beenden-Ladung des Runensteins dieses Laufs frei)
  quitFree(runId) {
    const s = this.load();
    return !s || s.runId !== runId || !s.usedQuit;
  },

  // Der Barbar dieses Laufs ist gefallen: ab jetzt zählt nur noch die Tod-Ladung
  markFallen(runId) {
    const s = this.load();
    if (!s || s.runId !== runId) return;
    s.fallen = true;
    this.save(s);
  },

  // Lauf vollendet (Abspann): sein Runenstein verfällt
  clear(runId) {
    const s = this.load();
    if (s && s.runId === runId) Store.set(checkpointKey(), null);
  },

  // Lauf am Runenstein fortsetzen; kind = 'quit' | 'death' (Modus: g.mode, vom Menü gesetzt)
  resume(kind) {
    const s = this.load();
    if (!s || (kind === 'death' ? s.usedDeath : s.usedQuit)) return false;
    if (kind === 'death') s.usedDeath = true; else s.usedQuit = true;
    s.fallen = false;
    this.save(s);

    const p = g.player;
    p.reset();
    g.hero = p.hero = s.hero;
    clearRunWorld();
    g.ng = s.ng; g.clears = s.clears; g.ending = null;
    g.mode = s.mode; g.circle = s.circle; g.circleGate = s.circleGate; g.circlePending = false;
    g.score = s.score; g.wave = s.wave; g.kills = s.kills; g.bestMult = s.bestMult; g.perfectBlocks = s.perfectBlocks;
    g.runId = s.runId; g.runName = s.runName; g.runTime = s.runTime;
    g.bossesSlain = s.bossesSlain;
    g.runBosses = s.runBosses;
    g.eventBag = s.eventBag; g.eventWave = s.eventWave; g.eventCount = {}; g.forceEvent = null; g.incident = null; g.altar = null; g.wager = null; g.props = [];
    g.vowT = 0; g.vowPick = null; g.vow = null; g.vowAfter = false;   // Bluteid (js/vows.js) gilt nie über den Runenstein hinweg
    g.practice = false; g.gaveUp = false; g.lastFoe = null; g.newRecord = false; g.newRank = -1; g.hintT = 0;
    g.diff = waveDifficulty(Math.max(1, g.wave), runTier());
    // Meisterschaft: derselbe eingefrorene Grad wie beim Sichern, die Lauf-EP gehen weiter
    masteryFreeze(s.mxLv);
    g.xpRun = s.xpRun; g.xpLog = s.xpLog; g.xpRealms = s.xpRealms;
    masteryLiveSync();
    Deeds.resume(s.deeds, kind);
    // wie applyNgStart, aber „Unbeugsam“ und Leben genau wie gesichert (Lebensbonus der Meisterschaft neu verrechnet)
    p.mods = s.mods; p.maxHp = Math.max(1, s.maxHp - s.mxHp + p.mx.hp); p.gear = s.gear;
    p.potions = Math.min(potionMax(p), s.potions); p.phoenix = Math.min(p.mods.phoenixMax, s.phoenix); p.dice = Math.min(DICE_MAX, s.dice);
    p.hp = p.hpLag = Math.min(p.maxHp, s.hp);
    g.gold = s.gold;
    g.biome = g.nextBiome = s.biome;
    // Reichsfolge, Portal-Angebot (summonMerchant übernimmt es, sofern es noch passt) und Besuche;
    // Baals Traum: Seelen – fehlen sie (älterer Runenstein), wird neu gewürfelt
    rollDream();
    g.realmOrder = s.realms;
    g.offer = s.offer;
    g.visited = s.visited;
    g.visitSeq = Math.max(s.visitSeq, ...Object.values(s.visited), 0);
    if (g.soulSwap && s.souls) g.soulSwap = s.souls;
    g.tribunalDone = s.tribunal;   // nach rollDream: das Tribunal kommt je Durchgang nur einmal
    Render.prepare(s.biome);
    g.stage = 'after';
    g.queue = [];
    setState('PLAYING');
    // die Schuld des Wucherbriefs wurde bei diesem Händler schon eingetrieben (bzw. eben erst aufgenommen)
    const debt = p.mods.debt;
    p.mods.debt = 0;
    summonMerchant(s.ngStart && !s.circleGate);
    p.mods.debt = debt;
    // summonMerchant räumt Vorräte und Einkäufe des Besuchs ab – hier gelten die gesicherten
    p.buffs = s.buffs;
    g.merchant.bought = s.bought;
    // … und dieselbe Auslage (fehlt ein Reiter, bleibt der frisch gezogene)
    if (s.stock) {
      Object.assign(g.merchant.stock, s.stock);
      g.shopSeen = Object.values(g.merchant.stock).flat();
    }
    g.merchant.rerolled = s.shopRerolled;
    const left = !s.usedQuit ? 'quit' : !s.usedDeath ? 'death' : null;
    g.toast = { text: left ? tr('toast.resumedLeft.' + left) : tr('toast.resumedLast'), t: 3.2 };
    return true;
  },
};

// Portal-Angebot des Runensteins prüfen (summonMerchant prüft zusätzlich, ob es zum Platz passt); ungültig → null
function validOffer(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.list)) return null;
  const ns = Math.floor(o.ns);
  const list = o.list.filter((id) => BIOME[id]);
  if (!(ns >= 0 && ns <= 4) || !list.length || list.length > 2 || list.length !== o.list.length || new Set(list).size !== list.length) return null;
  const lie = o.lie && typeof o.lie === 'object' && (o.lie.i === 0 || o.lie.i === 1) && o.lie.i < list.length
    && MID_REALMS.includes(o.lie.to) && !list.includes(o.lie.to) ? { i: o.lie.i, to: o.lie.to } : null;
  // Heimsuchungen je Tor (js/hauntings.js): nur bekannte, ohne Doppel; passen sie nicht, würfelt openGates nach
  const hs = Array.isArray(o.haunts) && o.haunts.length === list.length
    && o.haunts.every((h) => Array.isArray(h) && h.length <= 4 && h.every((id) => HAUNTS[id]) && new Set(h).size === h.length)
    ? o.haunts.map((h) => h.slice()) : undefined;
  return { ns, list, lie, rerolled: o.rerolled === true, haunts: hs };
}
function validXpLog(v) {
  const out = {};
  if (v && typeof v === 'object') for (const k of ['waves', 'bosses', 'realms', 'victory', 'kills']) if (Number.isFinite(v[k]) && v[k] > 0) out[k] = v[k];
  return out;
}
function validVisited(v) {
  const out = {};
  if (v && typeof v === 'object') for (const id of MID_REALMS) if (Number.isFinite(v[id]) && v[id] > 0) out[id] = Math.floor(v[id]);
  return out;
}

// Runenstein nach einem Boss setzen, mit Hinweis auf die beiden Ladungen
function setRunestone() {
  if (!Checkpoint.write(true)) return;
  pushBanner(() => ({ title: tr('banner.runestone'), sub: tr('banner.runestoneSub') }), { dur: 3.4, elite: true });
}

// Pausemenü: Speichern & Beenden (nur in der Händler-/Tor-Phase)
function saveAndQuit() {
  const endless = isEndless();
  g.confirm = null;
  Checkpoint.write(false);
  masteryCredit();     // Meisterschaft: was bis hier verdient ist, zählt schon
  Sfx.select();
  toMainMenu();
  g.toast = { text: tr(endless ? 'toast.savedEndless' : 'toast.saved'), t: 2.6 };
}
