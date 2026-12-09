'use strict';

/* =========================================================
   Status-Bildschirm (aus dem Pausemenü): Werte des Barbaren,
   Ausrüstung, Blutsegen und Vorräte. Zeichnen: drawStatus in js/render.js.
   Texte: status.* in js/i18n.js (Werte: status.stat.<id>, Gruppen: status.group.<id>).
   ========================================================= */

// Reiter (Name: status.tab.<id>); list = Reiter mit auswählbarer Liste
const STATUS_TABS = [
  { id: 'stats' },
  { id: 'gear', list: true },
  { id: 'boons', list: true },
  { id: 'supplies', list: true },
  { id: 'mastery', list: true },    // Meisterschaft (js/mastery.js): Grad, Narben und Startvorteile dieses Laufs
];
const STATUS_ROWS = 7;     // sichtbare Zeilen der Listen

/* Werte: val(S) rechnet aus einem Zustand S = { m: mods, buffs, maxHp, hero, ng }.
   Der Grundwert ist dieselbe Rechnung mit frischen Mods, ohne Vorräte und mit dem
   Start-Lebensmaximum – weicht der Wert ab, wird er hervorgehoben.
   fmt: int | pct (Faktor → %) | dec1s (je Sekunde) | sec | ms | bool
   lower: kleiner ist besser · only(S): Zeile nur dann (Eigenheiten eines Barbaren; leere Gruppen fallen weg)
   text(S, v): eigener Text statt fmt · label(S): Platzhalter für die Beschriftung (status.stat.<id>) */
// S.mx = Meister-Werte (p.mx) – Grund- und Laufwert tragen sie beide, hervorgehoben wird nur, was der Lauf dazubrachte
const statusOut = (S) => S.m.allDmg * S.mx.dmg * (S.buffs.warpaint ? SHOP_BUFF.warpaint : 1);   // wie Player.outMul
const STATUS_STATS = [
  // Spalte 0
  { col: 0, group: 'attack', stats: [
    // Doppelschnitt (Rhazka): „2 × 9“
    { id: 'slash', fmt: 'int', val: (S) => Math.round((heroAttack(S.hero, 'slash').dmg + S.mx.slash) * S.m.slashDmg * statusOut(S)),
      text: (S, v) => ((heroAttack(S.hero, 'slash').cuts || 1) > 1 && v ? tr('status.fmt.cuts', { n: fmtInt(heroAttack(S.hero, 'slash').cuts), d: fmtInt(v) }) : null) },
    { id: 'kick', fmt: 'int', val: (S) => Math.round(heroAttack(S.hero, 'kick').dmg * S.m.kickDmg * statusOut(S)) },
    { id: 'kickKb', fmt: 'pct', val: (S) => S.m.kickKb },
    { id: 'whirl', fmt: 'int', val: (S) => Math.round(heroWhirl(S.hero).dmg * S.m.whirlDmg * S.mx.ws * statusOut(S)) },
    { id: 'whirlHits', fmt: 'int', val: (S) => heroWhirl(S.hero).hits + S.m.whirlHits - WHIRL.hits + S.mx.whirlHits },
    { id: 'whirlRadius', fmt: 'pct', val: (S) => S.m.whirlRadius * S.mx.whirlRadius },
    { id: 'smash', fmt: 'int', val: (S) => Math.round(heroSmash(S.hero).dmg * S.m.smashDmg * S.mx.ws * statusOut(S)) },
    { id: 'smashRadius', fmt: 'pct', val: (S) => S.m.smashRadius },
    { id: 'smashCd', fmt: 'sec', lower: true, val: (S) => Math.max(SMASH.cdMin, heroSmash(S.hero).cd - S.m.smashCdCut - S.mx.smashCd) },
    { id: 'allDmg', fmt: 'pct', val: (S) => statusOut(S) },
    { id: 'energy', fmt: 'pct', val: (S) => S.m.energyGain * S.mx.energy },
    { id: 'frenzy', fmt: 'pct', val: (S) => S.m.frenzy },
    { id: 'execute', fmt: 'pct', val: (S) => S.m.execute },
    { id: 'thorns', fmt: 'pct', val: (S) => S.m.thorns },
  ] },
  { col: 0, group: 'move', stats: [
    { id: 'speed', fmt: 'pct', val: (S) => S.m.speed * S.mx.speed },
    { id: 'jump', fmt: 'pct', val: (S) => S.m.jump },
    { id: 'staminaRegen', fmt: 'dec1s', val: (S) => STAMINA.regen * S.m.staminaRegen * S.mx.stamina },
    { id: 'rollCost', fmt: 'int', lower: true, val: (S) => Math.round(STAMINA.cost * S.m.rollCost) },
  ] },
  // Spalte 1
  { col: 1, group: 'defense', stats: [
    { id: 'maxHp', fmt: 'int', val: (S) => S.maxHp },
    // Endloser Abstieg: gezahlte Zehnte (Baals Tribut senkt das Lebensmaximum)
    { id: 'tithes', fmt: 'int', lower: true, only: () => isEndless(), val: (S) => S.m.tithes | 0 },
    { id: 'dmgTaken', fmt: 'pct', lower: true, val: (S) => S.m.dmgTaken * S.mx.taken * (S.buffs.stoneskin ? SHOP_BUFF.stoneskin : 1) },
    { id: 'blockChip', fmt: 'pct', lower: true, val: (S) => (1 - PLAYER.blockReduce) * Math.max(BOON_FLOOR.block, S.m.blockChip * S.mx.blockChip) },
    { id: 'blockCost', fmt: 'int', lower: true, val: (S) => Math.round(STAMINA.cost * S.m.blockCost) },
    { id: 'perfect', fmt: 'ms', val: (S) => (PLAYER.perfectWindow + S.m.perfectWindow + S.mx.perfectWin) * 1000 },
    { id: 'dotTaken', fmt: 'pct', lower: true, val: (S) => S.m.dotTaken },
    // Frost (Frostpass) und Fäulnis (Pestdorf): wie lange sie halten – nur, wenn ein Schutz sie verändert (Salamanderhaut
    // verkürzt, das Bannsiegel lässt sie abprallen) oder das Reich im Durchgang liegt
    { id: 'frostThaw', fmt: 'ms', lower: true, only: (S) => S.m.dotTaken < 1 || S.buffs.ward || realmOrder().includes('pass'),
      val: (S) => FROST.thaw * S.m.dotTaken * 1000, text: (S) => (S.buffs.ward ? tr('status.fmt.warded') : null) },
    { id: 'blight', fmt: 'ms', lower: true, only: (S) => S.m.dotTaken < 1 || S.buffs.ward || realmOrder().includes('blight'),
      val: (S) => BLIGHT.t * S.m.dotTaken * 1000, text: (S) => (S.buffs.ward ? tr('status.fmt.warded') : null) },
    { id: 'blightHeal', fmt: 'pct', only: (S) => !S.buffs.ward && realmOrder().includes('blight'), val: () => BLIGHT.heal },
    { id: 'undying', fmt: 'bool', val: (S) => (S.m.undying ? 1 : 0) },
  ] },
  // Kampfkunst des gewählten Barbaren (nur Zeilen, die zu ihm gehören)
  { col: 1, group: 'art', stats: [
    // wie hexBurst, bleedTick und Player.rageStage / rageStep (js/combat.js, js/entities.js) – samt Barbarenwaren
    { id: 'hexBurst', fmt: 'int', only: (S) => heroPerk(S.hero, 'curse'), val: (S) => Math.round((HEX.dmg + S.mx.hexDmg) * S.m.slashDmg * S.m.hexDmg * statusOut(S)) },
    { id: 'bleed', fmt: 'dec1s', only: (S) => heroPerk(S.hero, 'bleed'), val: (S) => (BLEED.dps + S.mx.bleedDps) * S.m.bleedDmg,
      label: (S) => ({ t: fmtDec1(BLEED.t + S.mx.bleedT) }) },
    // Raserei: Stufen bis zur Obergrenze × Zuwachs je Stufe
    { id: 'rage', fmt: 'pct', only: (S) => heroPerk(S.hero, 'rage'),
      val: (S) => Math.round(((S.m.stacks.r_hunt ? KIN.hunt.rage : RAGE.max) + S.mx.rageMax) / RAGE.step) * (RAGE.step + S.mx.rageStep + S.m.rageStep) },
  ] },
  { col: 1, group: 'heal', stats: [
    { id: 'potion', fmt: 'pct', val: (S) => POTION.heal + S.m.potionHeal },
    { id: 'killHeal', fmt: 'int', val: (S) => S.m.killHeal + (S.buffs.bloodlust ? BLOODLUST_HEAL : 0) },
    { id: 'regen', fmt: 'dec1s', val: (S) => S.m.regen },
    { id: 'waveHeal', fmt: 'pct', val: (S) => S.m.waveHeal + tierRow(S.ng).heal },
    { id: 'gold', fmt: 'pct', val: (S) => S.m.goldMul * tierRow(S.ng).gold * (S.buffs.crowcoin ? SHOP_BUFF.crowcoin : 1) },
    { id: 'magnet', fmt: 'pct', val: (S) => (GOLD.magnet + S.m.magnet) / GOLD.magnet },
  ] },
];

const statusCtx = (p, ng) => ({ m: p.mods, mx: p.mx, buffs: p.buffs, maxHp: p.maxHp, hero: p.hero, ng });
const statusBase = (p, ng) => ({ m: newMods(), mx: p.mx, buffs: {}, maxHp: PLAYER.maxHp + p.mx.hp, hero: p.hero, ng });

// Wert als Text; 0 → „–“ (nicht vorhanden)
function statusFmt(st, v) {
  if (st.fmt === 'bool') return tr(v ? 'status.ready' : 'status.none');
  if (!v) return tr('status.none');
  switch (st.fmt) {
    case 'pct': return tr('opt.percent', { n: fmtInt(v * 100) });
    case 'dec1s': return tr('status.fmt.perSec', { n: fmtDec1(v) });
    case 'sec': return tr('status.fmt.sec', { n: fmtInt(v) });
    case 'ms': return tr('status.fmt.ms', { n: fmtInt(v) });
    default: return fmtInt(v);
  }
}

// Zeilen des Werte-Reiters: [{ col, group, rows: [{ id, text, d }] }], d = 1 besser, −1 schlechter, 0 unverändert
function statusStats(p, ng) {
  const S = statusCtx(p, ng), B = statusBase(p, ng);
  return STATUS_STATS.map((grp) => ({
    col: grp.col, group: grp.group,
    rows: grp.stats.filter((st) => !st.only || st.only(S)).map((st) => {
      const v = st.val(S), b = st.val(B);
      const diff = Math.abs(v - b) < 1e-6 ? 0 : (v > b) !== !!st.lower ? 1 : -1;
      return { id: st.id, lp: st.label ? st.label(S) : null, text: (st.text && st.text(S, v)) || statusFmt(st, v), d: diff, zero: !v };
    }),
  })).filter((grp) => grp.rows.length);
}

/* Einträge der Listen-Reiter: { kind: 'gear' | 'boon' | 'curse' | 'haunt' | 'supply' | 'buff', id, n, max, rare } */
function statusList(tab, p) {
  if (tab === 'gear') return Shop.gearList(p).map(([id, n]) => ({ kind: 'gear', id, n, max: Shop.max(id) }));
  // Blutsegen, darunter die Flüche verdorbener Segen (Albtraumsegen)
  if (tab === 'boons') return Boons.taken(p).map(([id, n]) => ({ kind: 'boon', id, n, max: Boons.max(id), rare: !!BOONS[id].rare }))
    .concat(Boons.cursesOf(p).map((id) => ({ kind: 'curse', id, n: Boons.curseLvOf(p, id) })))
    .concat(hauntIds().map((id) => ({ kind: 'haunt', id })));   // Heimsuchungen des Reichs (js/hauntings.js)
  // Meisterschaft: Grad, die vier Grundnarben, errungene Barbaren-Narben und Startvorteile (Grad dieses Laufs, g.mxLv)
  if (tab === 'mastery') {
    const r = g.mxLv, out = [{ kind: 'mx', sub: 'rank', rank: r }];
    MASTERY_PATH[heroId(p.hero)].base.forEach((b, i) => {
      const n = Mastery.baseCount(r, i);
      if (n > 0) out.push({ kind: 'mx', sub: 'base', id: b.id, i, n, max: 20 });
    });
    for (let k = 2; k <= r; k++) for (const u of Mastery.unlockAt(p.hero, k)) if (u.kind !== 'base') out.push({ ...u, kind: 'mx', sub: u.kind });
    return out;
  }
  if (tab === 'supplies') {
    const out = [];
    if (p.potions > 0) out.push({ kind: 'supply', id: 'potion', n: p.potions, max: potionMax(p) });
    if (p.phoenix > 0) out.push({ kind: 'supply', id: 'phoenix', n: p.phoenix, max: p.mods.phoenixMax });
    if (p.dice > 0) out.push({ kind: 'supply', id: 'dice', n: p.dice, max: 3 });
    for (const id of Object.keys(p.buffs)) out.push({ kind: 'buff', id });
    return out;
  }
  return [];
}

/* ---------- Öffnen & Bedienung ---------- */
function openStatus() {
  Sfx.select();
  g.statusSel = 0; g.statusTop = 0;      // der Reiter bleibt vom letzten Öffnen
  setState('STATUS');
}

function statusTabTo(i) {
  const n = STATUS_TABS.length;
  i = (i + n) % n;
  if (i === g.statusTab) return;
  g.statusTab = i; g.statusSel = 0; g.statusTop = 0;
  Sfx.select();
}

function updateStatus() {
  // zurück ins Pausemenü (Auswahl bleibt auf „Status“): ESC / B, Pause-Taste, Rechtsklick oder Link
  if (Input.wasPressed(KEYS.back) || Controls.pressedKey('pause') || Input.wasPressed(['Mouse2']) || Hits.click('statusLinks')) {
    Sfx.select();
    setState('PAUSED');
    return;
  }
  const tabClick = Hits.click('statusTab');
  if (tabClick) { statusTabTo(tabClick.i); return; }
  if (navPressed('Left')) { statusTabTo(g.statusTab - 1); return; }
  if (navPressed('Right')) { statusTabTo(g.statusTab + 1); return; }
  if (Input.wasPressed(KEYS.bindTab)) { statusTabTo(g.statusTab + (Input.wasPressed(['PadLB']) ? -1 : 1)); return; }

  const tab = STATUS_TABS[g.statusTab];
  if (!tab.list) return;
  const n = statusList(tab.id, g.player).length;
  if (!n) return;
  g.statusSel = clamp(g.statusSel, 0, n - 1);
  // Zeilen-Hits zählen ab der ersten sichtbaren Zeile (g.statusTop)
  const hov = Hits.hover('status'), click = Hits.click('status');
  if (hov && g.statusTop + hov.i !== g.statusSel) { g.statusSel = g.statusTop + hov.i; Sfx.select(); }
  if (click) g.statusSel = g.statusTop + click.i;
  if (navPressed('Up') || Input.wasPressed(['WheelUp'])) { g.statusSel = (g.statusSel + n - 1) % n; Sfx.select(); }
  else if (navPressed('Down') || Input.wasPressed(['WheelDown'])) { g.statusSel = (g.statusSel + 1) % n; Sfx.select(); }
  g.statusTop = clamp(g.statusTop, g.statusSel - STATUS_ROWS + 1, g.statusSel);
  g.statusTop = clamp(g.statusTop, 0, Math.max(0, n - STATUS_ROWS));
}
