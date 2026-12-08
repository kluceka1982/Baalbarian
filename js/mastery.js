'use strict';

/* =========================================================
   Meisterschaft der Barbaren (Meta-Progression, ab v0.8.0)
   Jeder Barbar sammelt in jedem Lauf Erfahrung (EP) und steigt bis Grad 100 auf.
   Jeder Aufstieg bringt eine Narbe: Grundnarbe (Leben, Schaden, Ausdauer, Rollenwert),
   Barbaren-Narbe (Grad 5, 15 … 95) oder Startvorteil (Grad 10, 20 … 100).
   Danach gibt es Ruhmessterne. Grad 100 = Gezeichnet (eigene Palette des Barbaren).

   Der Grad wird zu Laufbeginn eingefroren (g.mxLv); die Meister-Werte liegen in p.mx,
   nie in p.mods (Runenstein und NG+-Erbe speichern mods). Abgerechnet wird am Laufende
   als Hochwassermarke je Lauf (credit: { runId, xp }), damit Runenstein und New Game+
   nichts doppelt zählen. Konstanten: MASTERY, MX_NEUTRAL, MASTERY_PATH, MASTERY_PERKS
   in js/config.js; Texte: mastery.*, scar.*, palette.* in js/i18n.js.

   Speicher: baalbarian.mastery = { heroes: { <hero>: { xp, realms: [...] } }, credit: { runId, xp }, credits: { <runId>: xp } }
   credits (ab v0.9.0) hält die Marken der letzten CREDIT_KEEP Läufe: Blutarena und Endloser Abstieg haben je einen
   Runenstein, ein fortgesetzter Lauf darf seine schon gutgeschriebenen EP nicht ein zweites Mal bekommen. Die Marken
   der Läufe, die gerade einen Runenstein haben, fallen deshalb nie heraus (dazu höchstens CREDIT_KEEP andere).
             baalbarian.palette = { <hero>: 'normal' | 'marked' }
   ========================================================= */

const Mastery = (() => {
  const KEY = 'baalbarian.mastery', PAL_KEY = 'baalbarian.palette';
  // Knochenweiß und Blutgold kommen aus den Ruhmestaten (js/deeds.js)
  const PALETTES = ['normal', 'marked', 'bone', 'gold', 'abyss'];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const CREDIT_KEEP = 8;   // so viele Hochwassermarken (Läufe) bleiben gespeichert

  function blank() {
    const heroes = {};
    for (const id of HERO_IDS) heroes[id] = { xp: 0, realms: [] };
    return { heroes, credit: { runId: null, xp: 0 }, credits: {} };
  }

  // gespeicherten Stand lesen; unbekannte Barbaren und Reiche, kaputte Zahlen fallen weg
  function load() {
    const d = blank(), s = Store.get(KEY, null);
    if (!s || typeof s !== 'object') return d;
    const hs = s.heroes && typeof s.heroes === 'object' ? s.heroes : {};
    for (const id of HERO_IDS) {
      const h = hs[id];
      if (!h || typeof h !== 'object') continue;
      if (Number.isFinite(h.xp) && h.xp > 0) d.heroes[id].xp = Math.floor(h.xp);
      if (Array.isArray(h.realms)) d.heroes[id].realms = [...new Set(h.realms.filter((r) => typeof r === 'string' && own(BIOME, r)))];
    }
    const c = s.credit;
    if (c && typeof c === 'object' && typeof c.runId === 'string' && Number.isFinite(c.xp) && c.xp >= 0) d.credit = { runId: c.runId, xp: c.xp };
    const cs = s.credits && typeof s.credits === 'object' ? s.credits : {};
    // + die beiden Runenstein-Läufe
    for (const id of Object.keys(cs).slice(-(CREDIT_KEEP + 2))) if (Number.isFinite(cs[id]) && cs[id] >= 0) d.credits[id] = cs[id];
    return d;
  }

  let data = load();
  const save = () => Store.set(KEY, data);

  // Testlauf (?mastery=N): dieser Grad für alle Barbaren, nichts wird gespeichert
  let test = null;

  /* ---------- Kurve ---------- */
  // EP gesamt, um Grad r zu erreichen: Summe von base + step · (n − 1) für n = 1 … r − 1
  const xpFor = (r) => MASTERY.base * (r - 1) + MASTERY.step * (r - 1) * (r - 2) / 2;
  function rankOf(xp) {
    let r = 1;
    while (r < MASTERY.maxRank && xp >= xpFor(r + 1)) r++;
    return r;
  }
  const starsOf = (xp) => (rankOf(xp) < MASTERY.maxRank ? 0 : Math.floor((xp - xpFor(MASTERY.maxRank)) / MASTERY.star));

  const heroData = (hero) => data.heroes[heroId(hero)];
  const xp = (hero) => heroData(hero).xp;
  const rank = (hero) => (test !== null ? test : rankOf(xp(hero)));
  const stars = (hero) => (test !== null ? 0 : starsOf(xp(hero)));
  // Fortschritt zum nächsten Grad (bzw. zum nächsten Ruhmesstern) bei e EP: { rank, stars, have, need, k }
  function progressOf(e) {
    const r = rankOf(e);
    if (r >= MASTERY.maxRank) {
      const over = e - xpFor(MASTERY.maxRank), have = over % MASTERY.star;
      return { rank: r, stars: starsOf(e), have, need: MASTERY.star, k: have / MASTERY.star, star: true };
    }
    const have = e - xpFor(r), need = xpFor(r + 1) - xpFor(r);
    return { rank: r, stars: 0, have, need, k: have / need, star: false };
  }
  function progress(hero) {
    if (test === null) return progressOf(xp(hero));
    const pr = progressOf(xpFor(test));
    return { ...pr, stars: 0 };
  }

  /* ---------- Narben ---------- */
  const path = (hero) => MASTERY_PATH[heroId(hero)];
  // Zahl der Grundnarben bis Grad r: jeder Grad ab 2, der nicht durch 5 teilbar ist, dazu die letzte auf Grad 100
  // (so bekommt jeder der vier Werte genau 20 – der 80. Schritt fällt mit „Gezeichnet“ zusammen)
  const baseSteps = (r) => Math.max(0, r - 1 - Math.floor(r / 5)) + (r >= MASTERY.maxRank ? 1 : 0);
  // wie oft Grundnarbe i (0 Leben, 1 Schaden, 2 Ausdauer, 3 Rollenwert) bis Grad r errungen ist
  const baseCount = (r, i) => Math.max(0, Math.floor((baseSteps(r) - i + 3) / 4));
  // welche Grundnarbe auf Grad r dazukommt (oder −1)
  function baseAt(r) {
    if (r < 2) return -1;
    const n = baseSteps(r);
    return n > baseSteps(r - 1) ? (n - 1) % 4 : -1;
  }

  // Meister-Werte für p.mx
  function scars(hero, r) {
    const mx = { ...MX_NEUTRAL }, P = path(hero);
    P.base.forEach((b, i) => { mx[b.key] += b.add * baseCount(r, i); });
    for (const s of P.scars) {
      if (s.rank > r) continue;
      if (s.mul) mx[s.key] *= s.mul; else mx[s.key] += s.add;
    }
    return mx;
  }

  // Startvorteile bis Grad r: { potions, gold, dice, rite (0 / 1 / 2 = selten), phoenix, haggle }
  function perks(r) {
    const out = { potions: 0, gold: 0, dice: 0, rite: 0, phoenix: 0, haggle: 0 };
    for (const p of MASTERY_PERKS) {
      if (p.rank > r) continue;
      for (const k of Object.keys(out)) if (p[k]) out[k] += p[k];
    }
    return out;
  }

  // Aufstieg auf Grad r: { kind: 'base' | 'scar' | 'perk', id, i (Grundnarbe), n (Zähler), rank }
  function unlockAt(hero, r) {
    const out = [], P = path(hero);
    const bi = baseAt(r);
    if (bi >= 0) out.push({ kind: 'base', id: P.base[bi].id, i: bi, n: baseCount(r, bi), rank: r });
    for (const s of P.scars) if (s.rank === r) out.push({ kind: 'scar', id: s.id, rank: r });
    for (const p of MASTERY_PERKS) if (p.rank === r) out.push({ kind: 'perk', id: p.id, rank: r });
    return out;
  }
  // alles zwischen Grad a (ausschließlich) und b (einschließlich)
  function unlocksBetween(hero, a, b) {
    const out = [];
    for (let r = a + 1; r <= b; r++) out.push(...unlockAt(hero, r));
    return out;
  }
  // die nächsten n Aufstiege ab Grad r
  function next(hero, r, n = 3) {
    const out = [];
    for (let k = r + 1; k <= MASTERY.maxRank && out.length < n; k++) out.push(...unlockAt(hero, k));
    return out.slice(0, n);
  }

  /* ---------- Paletten (geteilt mit den späteren Ruhmestaten-Paletten) ---------- */
  function palStore() {
    const s = Store.get(PAL_KEY, null);
    return s && typeof s === 'object' ? s : {};
  }
  const paletteOpen = (hero, id) => id === 'normal' || (id === 'marked' && rank(hero) >= MASTERY.maxRank)
    || (id === 'bone' && Deeds.has('nightmare')) || (id === 'gold' && Deeds.goldOpen())
    || (id === 'abyss' && Deeds.deep() >= DEPTH_REWARD.palette);   // Lohn der Tiefe: tiefster je erreichter Kreis
  let testPal = {};   // Testlauf: Wahl nur für diese Sitzung
  function palette(hero) {
    const h = heroId(hero), want = test !== null ? testPal[h] || palStore()[h] : palStore()[h];
    return PALETTES.includes(want) && paletteOpen(h, want) ? want : 'normal';
  }
  function setPalette(hero, id) {
    const h = heroId(hero);
    if (!PALETTES.includes(id) || !paletteOpen(h, id)) return false;
    if (test !== null) { testPal[h] = id; return true; }
    const s = palStore();
    s[h] = id;
    Store.set(PAL_KEY, s);
    return true;
  }
  // Bogen-Variante für drawPlayerSprite: glow = volle Wut
  // fehlt ein Bogen, zeichnet js/sprites.js die normalen Farben
  const spritePal = (hero, glow) => {
    const p = palette(hero);
    return p === 'normal' ? (glow ? 'glow' : 'normal') : glow ? p + 'Glow' : p;
  };

  /* ---------- Abrechnung ---------- */
  const hasRealm = (hero, id) => heroData(hero).realms.includes(id);

  /* Lauf-EP gutschreiben (Tod, Aufgeben, Sieg, Speichern & Beenden). run = { hero, runId, xp, realms, log }.
     Nur der Zuwachs über die Hochwassermarke desselben Laufs zählt. Rückgabe für die Anzeige am Laufende. */
  const whole = (v) => Math.floor(v + 1e-6);   // Bruchteile (1 EP je 5 Kills) ohne Rundungsfehler
  // schon gutgeschriebene EP eines Laufs (Hochwassermarke)
  const doneOf = (runId) => Math.max(own(data.credits, runId) ? data.credits[runId] : 0, data.credit.runId === runId ? data.credit.xp : 0);
  function credit(run) {
    const h = heroId(run.hero), H = data.heroes[h];
    const done = doneOf(run.runId);
    const gain = Math.max(0, whole(run.xp) - whole(done));
    const before = H.xp, rFrom = rankOf(before), sFrom = starsOf(before);
    H.xp = before + gain;
    for (const id of run.realms || []) if (!H.realms.includes(id)) H.realms.push(id);
    data.credit = { runId: run.runId, xp: Math.max(done, run.xp) };
    delete data.credits[run.runId];   // zuletzt abgerechnet steht hinten; die ältesten fallen heraus
    data.credits[run.runId] = data.credit.xp;
    // Läufe mit Runenstein (Blutarena, Abstieg) behalten ihre Marke, sonst zählten ihre EP beim Fortsetzen doppelt
    const held = new Set();
    for (const k of ['baalbarian.checkpoint', 'baalbarian.checkpoint.endless']) {
      const s = Store.get(k, null);
      if (s && typeof s === 'object' && typeof s.runId === 'string') held.add(s.runId);
    }
    const ids = Object.keys(data.credits).filter((id) => !held.has(id));
    for (const id of ids.slice(0, Math.max(0, ids.length - CREDIT_KEEP))) delete data.credits[id];
    const rTo = rankOf(H.xp), sTo = starsOf(H.xp);
    const marked = rFrom < MASTERY.maxRank && rTo >= MASTERY.maxRank;
    save();
    if (marked) setPalette(h, 'marked');   // Gezeichnet: die Palette wird gleich angelegt (abwählbar in der Barbarenwahl)
    return { hero: h, gain, earlier: whole(done), total: whole(run.xp), log: run.log || {}, from: rFrom, to: rTo,
      starsFrom: sFrom, starsTo: sTo, marked, unlocks: unlocksBetween(h, rFrom, rTo), xpFrom: before, xpTo: H.xp };
  }

  /* Stand mitten im Lauf (EP-Leiste und Aufstieg im HUD): wie credit, nur ohne zu speichern –
     gespeicherte EP plus der Zuwachs dieses Laufs über seine Hochwassermarke. Testlauf: ab seinem Grad. */
  function live(hero, runId, runXp) {
    const run = whole(runXp || 0);
    if (test !== null) {
      const e = xpFor(test) + run;
      return { xp: e, rank: rankOf(e), stars: starsOf(e) };
    }
    const done = whole(doneOf(runId));
    const e = xp(hero) + Math.max(0, run - done);
    return { xp: e, rank: rankOf(e), stars: starsOf(e) };
  }

  /* ---------- Zurücksetzen, Export, Import ---------- */
  function reset() {
    data = blank();
    save();
    const s = palStore();
    for (const h of HERO_IDS) if (s[h] === 'marked') s[h] = 'normal';
    Store.set(PAL_KEY, s);
  }
  const exportData = () => JSON.parse(JSON.stringify(data.heroes));
  // Export einlesen: je Barbar gilt das Maximum der EP, die neuen Reiche werden vereinigt
  function merge(heroes) {
    if (!heroes || typeof heroes !== 'object') return false;
    let changed = false;
    for (const id of HERO_IDS) {
      const h = heroes[id];
      if (!h || typeof h !== 'object') continue;
      const H = data.heroes[id];
      if (Number.isFinite(h.xp) && h.xp > H.xp) { H.xp = Math.floor(h.xp); changed = true; }
      if (Array.isArray(h.realms)) for (const r of h.realms) if (typeof r === 'string' && own(BIOME, r) && !H.realms.includes(r)) { H.realms.push(r); changed = true; }
    }
    if (changed) save();
    return changed;
  }
  const any = () => HERO_IDS.some((h) => data.heroes[h].xp > 0);

  return {
    PALETTES, xpFor, rankOf, starsOf, xp, rank, stars, progress, progressOf, live,
    scars, perks, baseCount, unlockAt, unlocksBetween, next,
    palette, setPalette, paletteOpen, spritePal, hasRealm, credit, reset, exportData, merge, any,
    setTest(r) { test = r; testPal = {}; },
    get test() { return test; },
  };
})();

/* ---------- Texte der Narben (Barbarenwahl, Laufende, Status) ----------
   u = Eintrag aus Mastery.unlockAt / next / unlocksBetween: { kind: 'base' | 'scar' | 'perk', id, i, n, rank } */
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
// Zahl einer Grundnarbe: Leben ganz, alles andere in Prozent (erlittener Schaden ohne Vorzeichen, das steht im Text)
function scarBaseNum(id, v) { return id === 'hp' ? fmtInt(v) : fmtNum(Math.abs(v) * 100); }
const scarBaseDef = (hero, id) => MASTERY_PATH[heroId(hero)].base.find((b) => b.id === id);
// Werte im Text einer Barbaren-Narbe: n = Zuschlag, from/to = vorher/nachher
function scarArgs(hero, id) {
  const s = MASTERY_PATH[heroId(hero)].scars.find((x) => x.id === id);
  if (!s) return {};
  const ft = (base, d = 2) => ({ from: fmtNum(base, d), to: fmtNum(s.mul ? base * s.mul : base + s.add, d) });
  switch (s.key) {
    case 'perfectWin': return { n: fmtInt(s.add * 1000) };
    case 'riposteWin': case 'wardLife': case 'bleedT': case 'smashStun': case 'diveStun': return { n: fmtNum(s.add, 1) };
    case 'riposteMul': return ft(RIPOSTE.mul);
    case 'chainMul': return ft(CHAIN.mul);
    case 'chainGap': return ft(CHAIN.gap);
    case 'perfectBack': return ft(STAMINA.perfectBack, 0);
    case 'ironMul': return ft(IRONWILL.mul);
    case 'blockChip': case 'windup': case 'whirlRadius': return { n: fmtInt(Math.abs(1 - s.mul) * 100) };
    case 'finisher': return ft(HEROES.axe.whirl.finisher.dmg, 0);
    case 'cleaveWin': return ft(CLEAVE.window, 0);
    case 'hexDmg': return ft(HEX.dmg + (id === 'ruin' ? 5 : 0), 0);
    case 'hexCalm': return ft(HEX.calm, 0);
    case 'bleedDps': return ft(BLEED.dps + (id === 'flood' ? 1 : 0), 0);
    case 'rageStep': return { from: fmtInt(RAGE.step * 100), to: fmtInt((RAGE.step + s.add) * 100) };
    case 'rageMax': return { n: fmtInt(s.add * 100) };
    case 'impale': return ft(DIVE.impale, 1);
    case 'slash': return ft(heroAttack(hero, 'slash').dmg, 0);
    case 'taken': return { n: fmtInt(Math.abs(s.add) * 100) };
    default: return { n: fmtInt(s.add) };
  }
}
function scarName(hero, u) {
  if (u.kind === 'base') return tr('scar.base.' + u.id + '.name') + ' ' + (ROMAN[u.n] || fmtInt(u.n));
  if (u.kind === 'scar') return tr('scar.' + heroId(hero) + '.' + u.id + '.name');
  return tr('scar.perk.' + u.id + '.name');
}
// Wirkung dieses einen Schritts
function scarDesc(hero, u) {
  if (u.kind === 'base') return tr('scar.base.' + u.id + '.desc', scarBaseArgs(hero, u.id, 1));
  if (u.kind === 'scar') return tr('scar.' + heroId(hero) + '.' + u.id + '.desc', scarArgs(hero, u.id));
  return tr('scar.perk.' + u.id + '.desc');
}
// Gesamtwirkung einer Grundnarbe nach n Stufen (wie boon.<id>.sum)
function scarSum(hero, id, n) {
  return tr('scar.base.' + id + '.desc', scarBaseArgs(hero, id, n));
}
// Grundnarbe: Zahl plus Wirbel- und Sturzname des Barbaren, dem die Narbe gehört (nicht zwingend der gewählte)
function scarBaseArgs(hero, id, n) {
  const h = 'hero.' + heroId(hero);
  return { n: scarBaseNum(id, scarBaseDef(hero, id).add * n), whirl: tr(h + '.whirl'), smash: tr(h + '.smashName') };
}

/* ---------- Bildschirm im Hauptmenü (Zustand MASTERY, Zeichnen: drawMasteryView in js/render.js) ----------
   Reiter = die vier Barbaren, links Grad, EP und Summen, rechts der ganze Pfad Grad 2–100 (errungen hell, offen gedämpft).
   g.mxView = { hero, sel, top }: gewählter Barbar, markierter Eintrag, erste sichtbare Zeile */
const MX_VIEW_ROWS = 10;
// alle Aufstiege eines Barbaren in Reihenfolge (Grad 100 trägt zwei: letzte Grundnarbe und Startvorteil)
function masteryPath(hero) {
  const out = [];
  for (let r = 2; r <= MASTERY.maxRank; r++) out.push(...Mastery.unlockAt(hero, r));
  return out;
}
// Index des ersten offenen Eintrags (alles errungen: der letzte)
function mxViewNext(hero) {
  const path = masteryPath(hero), r = Mastery.rank(hero), i = path.findIndex((u) => u.rank > r);
  return i < 0 ? path.length - 1 : i;
}
function mxViewScroll() {
  const v = g.mxView, n = masteryPath(v.hero).length;
  v.top = clamp(v.top, v.sel - MX_VIEW_ROWS + 1, v.sel);
  v.top = clamp(v.top, 0, Math.max(0, n - MX_VIEW_ROWS));
}
// Barbar wählen: die Auswahl springt auf seine nächste offene Narbe (etwas Errungenes bleibt darüber sichtbar)
function mxViewHero(i, quiet) {
  const n = HERO_IDS.length, hero = HERO_IDS[((i % n) + n) % n], v = g.mxView;
  if (v && v.hero === hero) return;
  const sel = mxViewNext(hero);
  g.mxView = { hero, sel, top: Math.max(0, sel - 3) };
  mxViewScroll();
  if (!quiet) Sfx.select();
}
function openMasteryView() {
  Sfx.select();
  g.mxView = null;
  mxViewHero(HERO_IDS.indexOf(heroId(g.hero)), true);
  setState('MASTERY');
}
function updateMasteryView() {
  const v = g.mxView, link = Hits.click('mxLinks');
  // zurück ins Hauptmenü (Auswahl bleibt auf „Meisterschaft“): ESC / B, Enter, Rechtsklick oder Link
  if ((link && link.id === 'back') || Input.wasPressed(KEYS.back) || Input.wasPressed(KEYS.start) || Input.wasPressed(['Mouse2'])) {
    Sfx.select();
    setState('TITLE');
    return;
  }
  const i = HERO_IDS.indexOf(v.hero);
  const tab = Hits.click('mxHero');
  if (tab) { mxViewHero(tab.i); return; }
  if (navPressed('Left')) { mxViewHero(i - 1); return; }
  if (navPressed('Right')) { mxViewHero(i + 1); return; }
  if (Input.wasPressed(KEYS.bindTab)) { mxViewHero(i + (Input.wasPressed(['PadLB']) ? -1 : 1)); return; }
  // Mausrad: über der Liste blättern, sonst den Barbaren wechseln
  const overList = Hits.at('mxList');
  if (!overList && Input.wasPressed(['WheelUp'])) { mxViewHero(i - 1); return; }
  if (!overList && Input.wasPressed(['WheelDown'])) { mxViewHero(i + 1); return; }
  const n = masteryPath(v.hero).length, was = v.sel;
  const hov = Hits.hover('mxPath'), click = Hits.click('mxPath');
  if (hov) v.sel = v.top + hov.i;
  if (click) v.sel = v.top + click.i;
  if (navPressed('Up') || (overList && Input.wasPressed(['WheelUp']))) v.sel--;
  else if (navPressed('Down') || (overList && Input.wasPressed(['WheelDown']))) v.sel++;
  else if (Input.wasPressed(KEYS.pageUp)) v.sel -= MX_VIEW_ROWS;
  else if (Input.wasPressed(KEYS.pageDown)) v.sel += MX_VIEW_ROWS;
  else if (Input.wasPressed(KEYS.listHome)) v.sel = 0;
  else if (Input.wasPressed(KEYS.listEnd)) v.sel = n - 1;
  v.sel = clamp(v.sel, 0, n - 1);
  if (v.sel !== was) Sfx.select();
  mxViewScroll();
}
