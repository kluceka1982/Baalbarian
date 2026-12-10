'use strict';

/* =========================================================
   Bluteid und Vorzeichen (seit v0.9.7)
   Die gewöhnliche Segenswahl gibt es nur noch nach jeder zweiten Welle und vor jedem Boss (boonWave).
   Die freien Wellen dazwischen gehen meist ohne Tafel in die nächste über. Selten – höchstens einmal je Reich, im
   Schnitt etwa dreimal je Durchgang (vowDue) – öffnet sich die Bluteid-Tafel (Zustand VOW): oben das Vorzeichen der
   nächsten Welle (Gegner, neue Gegnertypen, ob danach der Herr wartet – reine Auskunft, Ereignisse bleiben
   Überraschung), darunter zwei zufällige Eide und „Weiterziehen“. Sie wartet ohne Frist. Ein Eid erschwert nur die
   nächste Welle und zahlt nach ihr Gold (Faktor auf jede Münze, dropGold in js/shop.js) und Punkte aus.
   Wirkung: hp/dmg/speed/tokens über g.diff (vowDiff in startWave), count/champ beim Aufbau der Welle (buildWave),
   noHeal sperrt jede Heilung außer dem Heiltrank, bis die Welle gewertet ist (vowDry, healPlayer in js/combat.js).
   Ein Duell kommt nie unter einem Eid (startWave): Horde und Fürsten blieben dort ohne Wirkung.
   Texte: vow.* in js/i18n.js
   ========================================================= */

// chance = Aussicht auf die Tafel je freier Welle (zwei je Reich, die zweite zählt nur, wenn die erste leer blieb)
const VOW_CFG = { chance: 0.37, offer: 2 };

// Segenswahl nach Welle n (je Kreis 1–25): jede zweite Welle und die letzte vor dem Boss
const BOON_RHYTHM = { every: 2 };
const boonWave = (n) => n % BOON_RHYTHM.every === 0 || n % 5 === 0;

// Eide: Erschwernis der nächsten Welle (hp/dmg/speed = Faktoren, count = Gegnerzahl ×, champ = Champions +,
// tokens = Angriffs-Token +, noHeal = keine Heilung in und nach der Welle außer durch Heiltränke) und Lohn (gold = Münzfaktor, score = Punkte)
const VOWS = {
  blades: { dmg: 1.4, gold: 2, score: 1500 },
  horde:  { count: 1.5, gold: 1.75, score: 1500 },   // mehr Gegner lassen ohnehin mehr Münzen fallen
  iron:   { hp: 1.5, gold: 1.9, score: 1500 },
  lords:  { champ: 2, gold: 1.75, score: 2000 },
  thirst: { noHeal: true, gold: 2, score: 1500 },
  haste:  { speed: 1.25, tokens: 1, gold: 1.9, score: 1500 },
};
const VOW_IDS = Object.keys(VOWS);
const vowPct = (k) => fmtInt(Math.round((k - 1) * 100));
// Platzhalter der Kartentexte (vow.<id>.desc): n = Erschwernis, k = Goldlohn in %, s = Punkte
function vowParams(id) {
  const V = VOWS[id];
  const n = V.dmg ? vowPct(V.dmg) : V.count ? vowPct(V.count) : V.hp ? vowPct(V.hp) : V.speed ? vowPct(V.speed) : V.champ ? fmtInt(V.champ) : '';
  return { n, k: vowPct(V.gold), s: fmtInt(V.score) };
}

// laufender Eid (gilt für die Welle, die gerade läuft bzw. als Nächstes beginnt) oder null
const activeVow = () => { try { return g.vow ? VOWS[g.vow] : null; } catch (e) { return null; } };
const vowGold = () => { const V = activeVow(); return V ? V.gold : 1; };
// Eid des Durstes: nichts heilt außer dem Heiltrank
const vowDry = () => { const V = activeVow(); return !!(V && V.noHeal); };

// Kennwerte der Welle mit dem Eid
function vowDiff(D) {
  const V = activeVow();
  if (!V) return D;
  return { ...D,
    hp: D.hp * (V.hp || 1), dmg: D.dmg * (V.dmg || 1), speed: D.speed * (V.speed || 1),
    attackers: D.attackers + (V.tokens || 0) };
}

/* ---------- Vorzeichen: Gegner der nächsten Welle ---------- */
function vowPortent(n) {
  const pool = wavePool(n), seen = new Set(), all = [], fresh = [];
  for (const r of ROLES) for (const x of pool[r]) {
    if (seen.has(x.type)) continue;
    seen.add(x.type);
    (introWave(x.type) === n ? fresh : all).push(x.type);
  }
  return { n, types: fresh.concat(all), fresh, boss: n % 5 === 0 };
}

/* ---------- Tafel ---------- */
// Reich (Abschnitt zu fünf Wellen) der laufenden Welle, im Abstieg über die Kreise hinweg gezählt
const vowRealm = () => Math.ceil(absWave() / 5);

// Kommt nach dieser freien Welle ein Bluteid? Nie zweimal je Reich, nie vor dem geplanten Schattentribunal
function vowDue() {
  if (START_VOW) return true;
  if (g.vowRealm === vowRealm() || (g.tribunalAt === g.wave + 1 && !g.tribunalDone)) return false;
  return Math.random() < VOW_CFG.chance;
}

// nach einer freien Welle (und ihrer Zusatzwahl): selten die Tafel, sonst gleich die nächste Welle
function afterFreeWave() {
  g.vowT = 0;
  if (vowDue()) openVow();
  else startWave(g.wave + 1, 2.2);
}

function openVow() {
  g.vowT = 0;
  g.vowRealm = vowRealm();
  const n = g.wave + 1;
  const offer = VOW_IDS.slice();
  for (let i = offer.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [offer[i], offer[j]] = [offer[j], offer[i]];
  }
  g.vowPick = { list: offer.slice(0, VOW_CFG.offer).concat('pass'), sel: VOW_CFG.offer, portent: vowPortent(n) };
  g.arrows = [];
  g.player.buffer = null;
  setState('VOW');
  Sfx.omen();
}

function chooseVow(i) {
  const v = g.vowPick;
  if (!v) return;
  const id = v.list[i];
  g.vowPick = null;
  g.vow = id === 'pass' ? null : id;
  setState('PLAYING');
  if (g.vow) {
    Sfx.curse();
    const p = g.player, tx = clamp(p.x, g.cam.x + 270, g.cam.x + VIEW_W - 270);
    fxText(g, tx, p.y - 150, tr('vow.' + id + '.name'), '#ff7a6a', 18, 2.2);
  } else Sfx.select();
  startWave(g.wave + 1, 2.2);
}

function updateVow() {
  const v = g.vowPick;
  if (!v) return;
  const n = v.list.length;
  const hov = Hits.hover('vow'), click = Hits.click('vow');
  if (click) { chooseVow(click.i); return; }
  if (hov && hov.i !== v.sel) { v.sel = hov.i; Sfx.select(); }
  if (navPressed('Left')) { v.sel = (v.sel + n - 1) % n; Sfx.select(); }
  if (navPressed('Right')) { v.sel = (v.sel + 1) % n; Sfx.select(); }
  for (let k = 0; k < n; k++) if (Input.wasPressed(['Digit' + (k + 1), 'Numpad' + (k + 1)])) { chooseVow(k); return; }
  if (Input.wasPressed(KEYS.start) || Controls.pressedKey('slash')) chooseVow(v.sel);
}

// Welle mit Eid überstanden: Punkte und Lohn-Text (das Gold kam schon mit jeder Münze); line = Zeile der Lohn-Texte
function vowCleared(tx, y) {
  const V = activeVow();
  if (!V) return;
  const id = g.vow;
  addScore(g, V.score);
  fxText(g, tx, y, tr('vow.kept', { name: tr('vow.' + id + '.name'), n: fmtInt(V.score) }), '#ff9a7a', 16, 2.4);
  g.vow = null;
}
