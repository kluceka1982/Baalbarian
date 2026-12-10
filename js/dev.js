'use strict';

/* =========================================================
   Developer-Modus: Cheats zum Testen – nur mit index.html?dev=1
   Schnelltasten im Kampf (DEV_KEYS in js/config.js) und ein Dev-Menü (Zustand DEV,
   aus dem Kampf mit ^ bzw. aus der Pause). Die Arena bleibt im Menü eingefroren.
   Jeder Lauf, in dem ein Cheat benutzt wird oder ein Kampf-Schalter an ist, wird zum
   Testlauf (g.practice): kein Rekord, keine Ruhmeshalle, keine Statistik, kein Runenstein.
   Hitboxen und FPS-Anzeige zählen nicht als Cheat.
   Schalter und Tempo werden unter baalbarian.dev gemerkt (überleben ein Neuladen).
   ========================================================= */

const DEV_TABS = ['combat', 'flow', 'supplies', 'chance', 'deeds', 'might'];
const DEV_FLAGS = ['god', 'oneHit', 'stamina', 'rage', 'hitbox', 'fps', 'fullShop'];
const DEV_CHEATS = ['god', 'oneHit', 'stamina', 'rage', 'fullShop'];   // fullShop: der Händler zeigt seinen ganzen Pool   // machen den Lauf zum Testlauf
const DEV_GOLD = 500;
const DEV_STORE = 'baalbarian.dev';
const devBoons = () => Object.keys(BOONS).filter((id) => !BOONS[id].fallback);

const Dev = {
  on: new URLSearchParams(location.search).get('dev') === '1',
  god: false, oneHit: false, stamina: false, rage: false, hitbox: false, fps: false, fullShop: false,
  speedI: DEV_SPEEDS.indexOf(1),
  tab: 0, from: 'PLAYING',
  waveSel: 1, bossSel: 0, ngSel: 0, boonSel: 0, incidentSel: 0, propSel: 0, affixSel: 0, hauntSel: 0, realmSel: 0, offerSel: 0, afflictSel: 0, deedSel: 0,
  fpsN: 0, fpsT: 0, fpsVal: 0,

  get speed() { return this.on ? DEV_SPEEDS[this.speedI] : 1; },
  speedLabel(s = this.speed) { return '×' + s.toLocaleString(Lang.locale, { maximumFractionDigits: 2 }); },
  // ein Kampf-Schalter oder ein anderes Tempo als ×1 ist an
  used() { return this.on && (DEV_CHEATS.some((k) => this[k]) || this.speed !== 1); },

  load() {
    if (!this.on) return;
    const s = Store.get(DEV_STORE, null);
    if (!s || typeof s !== 'object') return;
    for (const k of DEV_FLAGS) if (typeof s[k] === 'boolean') this[k] = s[k];
    if (Number.isInteger(s.speedI)) this.speedI = clamp(s.speedI, 0, DEV_SPEEDS.length - 1);
  },
  save() {
    const o = { speedI: this.speedI };
    for (const k of DEV_FLAGS) o[k] = this[k];
    Store.set(DEV_STORE, o);
  },

  taint() { g.practice = true; },
  toast(key, params) { g.toast = { text: tr(key, params), t: 1.8 }; },
  // im Kampf ist eine Aktion nur sinnvoll, solange der Barbar lebt
  alive() { return !g.player.dead; },

  /* ---------- Schalter ---------- */
  toggle(k) {
    this[k] = !this[k];
    this.save();
    if (this[k] && DEV_CHEATS.includes(k)) this.taint();
    Sfx.select();
    this.toast('dev.toast.toggle', { name: tr('dev.' + k), state: onOff(this[k]) });
  },
  setSpeed(i) {
    const n = DEV_SPEEDS.length;
    this.speedI = ((i % n) + n) % n;
    this.save();
    if (this.speed !== 1) this.taint();
    Sfx.select();
    this.toast('dev.toast.speed', { n: this.speedLabel() });
  },

  /* ---------- Vorräte ---------- */
  refill() {
    const p = g.player;
    if (!this.alive()) return;
    this.taint();
    healPlayer(g, p.maxHp, 16, 1.2, true);
    p.dot = null; p.blight = null; p.frost = null; p.blindT = 0; p.slowT = 0; p.chill = null;
    p.energy = ENERGY.max; p.stamina = STAMINA.max;
    Sfx.potion();
    this.toast('dev.toast.refill');
  },
  gold() {
    this.taint();
    g.gold += DEV_GOLD;
    Sfx.select();
    this.toast('dev.toast.gold', { n: fmtInt(DEV_GOLD) });
  },
  supplies() {
    const p = g.player;
    this.taint();
    p.potions = Math.max(p.potions, potionMax(p));
    p.phoenix = Math.max(p.phoenix, p.mods.phoenixMax);
    p.dice = Math.max(p.dice, 3);
    p.potionFlash = 0.5;
    Sfx.potion();
    this.toast('dev.toast.supplies');
  },
  // Händler: neue Auslage, der Knochenwürfel im Laden ist wieder frei
  restock() {
    if (!g.merchant) { Sfx.denied(); this.toast('dev.toast.noMerchant'); return; }
    this.taint();
    Shop.rollStock(g);
    g.merchant.rerolled = false;
    g.shopSel = 0; g.shopTop = 0; g.shopSelBy = {};
    Sfx.dice();
    this.toast('dev.toast.restock');
  },
  giveBoon(id) {
    const p = g.player, name = tr('boon.' + id + '.name');
    if (Boons.stack(p, id) >= Boons.max(id)) { Sfx.denied(); this.toast('dev.toast.boonMax', { name }); return; }
    this.taint();
    Boons.apply(g, id);
    Sfx.boon();
    this.toast('dev.toast.boon', { name, n: fmtInt(Boons.stack(p, id)), max: fmtInt(Boons.max(id)) });
  },

  /* ---------- Ablauf ---------- */
  killAll() {
    if (!this.alive()) return;
    this.taint();
    let n = 0;
    for (const e of g.enemies) if (!e.dead) { killEnemy(g, e); n++; }
    const b = g.boss;
    if (b && !b.dead) { bossDie(g, b); n++; }
    this.toast('dev.toast.killed', { n: fmtInt(n) });
  },
  // Welle überspringen: Warteschlange leeren, alles töten – danach läuft das normale Wellenende
  skip() {
    if (!this.alive()) return;
    if (g.boss) { this.skipPhase(); return; }
    if (g.stage !== 'wave' || g.gate || g.boonT > 0 || g.vowT > 0) { Sfx.denied(); this.toast('dev.toast.noWave'); return; }
    g.queue = []; g.waveIntroT = 0;
    this.killAll();
  },
  // Boss bis zur nächsten Phasengrenze verwunden (in der letzten Phase: tödlich)
  skipPhase() {
    const b = g.boss;
    if (!b || b.dead || !this.alive()) { Sfx.denied(); this.toast('dev.toast.noBoss'); return; }
    if (b.mode !== 'fight') { Sfx.denied(); this.toast('dev.toast.bossBusy'); return; }
    this.taint();
    const next = b.phaseHp[b.phase], bb = b.D.bbox(b);
    bossDamage(g, b, next !== undefined ? b.hp - next : b.hp, bb.x + bb.w / 2, bb.y + bb.h / 2, 'slash');
  },
  // Arena für einen Sprung räumen (wie vor einem Boss, dazu Händler, Tor und Segenswahl)
  clearField() {
    const p = g.player;
    g.boss = null; Arena.reset();
    g.enemies = []; g.arrows = []; g.hazards = []; g.queue = []; g.portals = []; g.rings = []; g.banners = [];
    g.merchant = null; g.gate = null; g.sectionMouse = false;
    g.boonT = 0; g.boonChoices = null; g.bonusBoon = false; g.boonExtra = false; g.vowT = 0; g.vowPick = null; g.vow = null; g.vowAfter = false;
    g.event = null; g.event2 = null; g.forceEvent = null; g.incident = null; g.altar = null; g.props = [];
    for (const c of g.coins) c.pull = true;
    p.dot = null; p.blight = null; p.frost = null; p.blindT = 0; p.slowT = 0; p.chill = null; p.attack = null; p.buffer = null; p.dodge = null; p.smash = null; p.autoWalk = null;
    p.x = clamp(p.x, Arena.l + 60, Arena.r - 60);
  },
  jumpWave(n) {
    if (!this.alive()) return;
    this.taint();
    this.clearField();
    setState('PLAYING');
    startWave(n, 1.2);
  },
  jumpBoss(i) {
    if (!this.alive()) return;
    const id = BOSS_IDS[i];
    this.taint();
    this.clearField();
    setState('PLAYING');
    // ein mittleres Reich, das nicht im Durchgang steht, rückt an den laufenden bzw. nächsten mittleren Platz
    if (MID_REALMS.includes(id) && realmOrder().indexOf(id) < 0) placeRealm(id, clamp(Math.ceil(Math.max(1, g.wave) / 5) - 1, 1, 3));
    g.wave = realmOrder().indexOf(id) * 5 + 5;   // die Portale stellen das Reich an wechselnde Plätze
    enterBiome(id);
    g.nextBiome = id;
    Render.prepare(id);
    startBoss();
  },
  // zum ersten Wellenplatz eines Reichs springen; ein mittleres Reich außerhalb des Durchgangs rückt an den laufenden
  // bzw. nächsten mittleren Platz (wie beim Bosssprung)
  jumpRealm(id) {
    if (!this.alive()) return;
    this.taint();
    this.clearField();
    setState('PLAYING');
    if (MID_REALMS.includes(id) && realmOrder().indexOf(id) < 0) placeRealm(id, clamp(Math.ceil(Math.max(1, g.wave) / 5) - 1, 1, 3));
    startWave(realmOrder().indexOf(id) * 5 + 1, 1.2);
  },
  // in eine New-Game+-Stufe wechseln (0 = Normal): wie das echte NG+, aber ohne Storybild und ohne gespeichertes Erbe;
  // der Barbar behält Segen, Gold und Waren
  jumpNg(n) {
    if (!this.alive()) return;
    this.taint();                 // vor enterNgStage, damit Stats.max('ng') nicht zählt
    this.clearField();
    clearRunWorld();
    setState('PLAYING');
    g.ng = clamp(n, 0, NG_MAX); g.clears = Math.max(g.clears, g.ng); g.ending = null;
    if (g.ng > 0) { enterNgStage(); return; }   // Banner, Händler, Tor in die Ruinen; würfelt Baals Traum
    rollDream();
    enterBiome('ruins');
    Render.prepare('ruins');
    startWave(1, 1.2);
  },

  /* ---------- Portale: Trugportal am offenen Tor-Paar an- bzw. abschalten ---------- */
  lie() {
    const gt = g.gate;
    if (!gt || gt.state === 'enter' || gt.list.length < 2 || !g.offer) { Sfx.denied(); this.toast('dev.toast.noGates'); return; }
    const rest = offerPool(gt.ns).filter((id) => !g.offer.list.includes(id));
    if (!g.offer.lie && !rest.length) { Sfx.denied(); this.toast('dev.toast.noLie'); return; }
    this.taint();
    g.offer.lie = g.offer.lie ? null : { i: Math.random() < 0.5 ? 0 : 1, to: pick(rest) };
    openGates(gt.list.map((o) => o.x));
    Sfx.select();
  },

  // Angebot am offenen Tor-Paar: das gewählte Reich steht im linken Tor (ohne Lüge)
  offer(id) {
    const gt = g.gate;
    if (!gt || (gt.state !== 'idle' && gt.state !== 'open') || gt.list.length < 2 || !g.offer) { Sfx.denied(); this.toast('dev.toast.noGates'); return; }
    const pool = offerPool(gt.ns);
    if (!pool.includes(id)) { Sfx.denied(); this.toast('dev.toast.noOffer', { name: tr('biome.' + id) }); return; }
    this.taint();
    const other = g.offer.list.find((x) => x !== id && pool.includes(x)) || pool.find((x) => x !== id);
    g.offer.list = [id, other]; g.offer.lie = null;
    openGates(gt.list.map((o) => o.x));
    Sfx.select();
  },
  // Frost (ein Stapel) oder Fäulnis auf den Barbaren legen
  afflict(kind) {
    if (!this.alive()) return;
    this.taint();
    if (kind === 'frost') frostPlayer(g, null); else blightPlayer(g);
  },

  /* ---------- Ruhmestaten (js/deeds.js): zum Prüfen von Plakette, Gong, Bildschirm und Paletten ---------- */
  deed(id) {
    this.taint();
    const name = tr('deed.' + id + '.name');
    if (!Deeds.unlock(id)) { Sfx.denied(); this.toast('dev.toast.deedHad', { name }); return; }
    Sfx.select();
    this.toast('dev.toast.deed', { name });
  },
  deedsReset() {
    this.taint();
    Deeds.reset();
    Sfx.toll();
    this.toast('dev.toast.deedsReset');
  },

  /* ---------- Zufall in den Wellen (docs/zufalls-wellen.md) ---------- */
  // nur mitten in einer Welle (kein Boss, kein Händler, keine Segenswahl)
  inWave() {
    if (this.alive() && g.stage === 'wave' && !g.boss && !g.gate && !(g.boonT > 0) && !(g.vowT > 0)) return true;
    Sfx.denied(); this.toast('dev.toast.noWave');
    return false;
  },
  // Zwischenfall sofort auslösen, auch außerhalb seines Reichs
  incident(id) {
    if (!this.inWave()) return;
    this.taint();
    g.incident = { id, at: 0, total: Math.max(1, g.queue.length + g.enemies.length), done: false };
    fireIncident(g, g.incident);
    this.close();
  },
  // Arena-Objekt eine Armlänge vor dem Barbaren aufstellen
  prop(id) {
    if (!this.inWave()) return;
    const p = g.player;
    this.taint();
    g.props.push(newProp(id, clamp(p.x + (p.facing || 1) * 110, Arena.l + 40, Arena.r - 40)));
    g.propLabelT = PROP.label;
    this.close();
  },
  // Affix an den nächsten Gegner (er wird zum Champion); ohne Gegner im Feld an den nächsten aus der Warteschlange
  affix(id) {
    if (!this.inWave()) return;
    const p = g.player;
    let best = null;
    for (const e of g.enemies) if (!e.dead && !e.duelist && !e.bounty && (!best || Math.abs(e.x - p.x) < Math.abs(best.x - p.x))) best = e;
    const name = tr('affix.' + id);
    if (best) {
      if (best.affixes && best.affixes.includes(id)) { Sfx.denied(); this.toast('dev.toast.affixHas', { name }); return; }
      this.taint();
      best.elite = true;
      best.affixes = (best.affixes || []).concat(id);
      if (AFFIXES[id].setup) AFFIXES[id].setup(best, g);
    } else {
      const entry = g.queue.find((q) => !q.shadow);
      if (!entry) { Sfx.denied(); this.toast('dev.toast.noFoe'); return; }
      this.taint();
      entry.elite = true;
      entry.affixes = [...new Set((entry.affixes || []).concat(id))];
    }
    Sfx.boon();
    this.toast('dev.toast.affix', { name });
  },

  // Heimsuchung (js/hauntings.js) für das laufende Reich an- bzw. abschalten; Wellenwerte gelten ab der nächsten Welle
  haunt(id) {
    if (!this.inWave()) return;
    this.taint();
    const realm = biomeFor(g.wave).id;
    const ids = g.haunt && g.haunt.realm === realm ? g.haunt.ids.slice() : [];
    const had = ids.includes(id);
    const next = had ? ids.filter((x) => x !== id) : ids.concat(id);
    g.haunt = next.length ? { realm, ids: next } : null;
    if (id === 'ashfall') g.ashfallT = 0.5;
    Sfx.select();
    this.toast(had ? 'dev.toast.hauntOff' : 'dev.toast.haunt', { name: tr('haunt.' + id + '.name') });
  },

  /* ---------- Blutmaß (js/might.js): Protokoll exportieren bzw. leeren – kein Cheat ---------- */
  mightExport() {
    const n = Might.log().length;
    if (!n) { Sfx.denied(); this.toast('dev.toast.mightEmpty'); return; }
    Might.exportFile();
    Sfx.select();
    this.toast('dev.toast.mightExport', { n: fmtInt(n) });
  },
  mightClear() {
    if (!Might.log().length) { Sfx.denied(); this.toast('dev.toast.mightEmpty'); return; }
    Might.clearLog();
    Sfx.select();
    this.toast('dev.toast.mightCleared');
  },

  /* ---------- Menü ---------- */
  open() {
    this.from = g.state === 'PAUSED' ? 'PAUSED' : 'PLAYING';
    this.ngSel = g.ng;
    Sfx.select();
    setState('DEV');
  },
  close() {
    Sfx.select();
    setState(this.from);
  },
  tabTo(i) {
    const n = DEV_TABS.length;
    i = ((i % n) + n) % n;
    if (i === this.tab) return;
    this.tab = i;
    g.menuSel.dev = 0;
    Sfx.select();
  },

  /* ---------- je Schritt ---------- */
  // Schnelltasten im Kampf; true, wenn das Dev-Menü aufging
  keys() {
    if (!this.on || Input.typing) return false;
    const k = (id) => Input.wasPressed(DEV_KEYS[id]);
    if (k('menu')) { this.open(); return true; }
    if (k('god')) this.toggle('god');
    if (k('oneHit')) this.toggle('oneHit');
    if (k('hitbox')) this.toggle('hitbox');
    if (k('speed')) this.setSpeed(this.speedI + 1);
    if (k('killAll')) this.killAll();
    if (k('skip')) this.skip();
    if (k('refill')) this.refill();
    return false;
  },
  // Dauerwirkung der Schalter (nur im Kampf)
  tick() {
    if (!this.on) return;
    if (this.used()) g.practice = true;
    const p = g.player;
    if (p.dead) return;
    if (this.stamina) p.stamina = STAMINA.max;
    if (this.rage && !p.whirl) p.energy = ENERGY.max;
  },
  // Bilder je Sekunde, über eine halbe Sekunde gemittelt
  frame(now) {
    if (!this.on) return;
    this.fpsN++;
    if (!this.fpsT) this.fpsT = now;
    if (now - this.fpsT >= 500) {
      this.fpsVal = this.fpsN * 1000 / (now - this.fpsT);
      this.fpsN = 0; this.fpsT = now;
    }
  },
  // aktive Schalter für die HUD-Zeile
  hudParts() {
    const out = DEV_CHEATS.filter((k) => this[k]).map((k) => tr('dev.hud.' + k));
    if (this.speed !== 1) out.push(this.speedLabel());
    return out;
  },
};
Dev.load();

// Barbar wechseln (Dev-Menü): laufender Angriff, Wirbel und Sturz enden, Eigenheiten und Bilder wechseln sofort
function devHero(d) {
  const p = g.player, n = HERO_IDS.length;
  const id = HERO_IDS[(HERO_IDS.indexOf(heroId(p.hero)) + d + n) % n];
  p.attack = null; p.buffer = null; p.whirl = null; p.smash = null; p.blocking = false;
  p.chainN = 0; p.riposteT = 0; p.rageLv = 0; p.shade = null;
  p.hero = g.hero = id;
  Sfx.select();
}

// Reiche für „Zum Reich springen“ (Ruinen, die elf mittleren, Hölle) und die Zustände für „Zustand auflegen“
const DEV_REALMS = ['ruins', ...MID_REALMS, 'hell'];
const DEV_AFFLICT = ['frost', 'blight'];

// Dev-Menü: sechs Reiter, Einträge im Format von js/menu.js
// Bezeichnung mit Schnelltaste in Klammern, z. B. „Gottmodus (F2)“
const devLabel = (id, key) => (key ? tr('dev.withKey', { name: tr('dev.' + id), key: Controls.label(DEV_KEYS[key][0]) }) : tr('dev.' + id));

MENUS.dev = () => {
  const flag = (k, key) => ({ id: k, label: () => devLabel(k, key), value: () => onOff(Dev[k]), act: () => Dev.toggle(k), adjust: () => Dev.toggle(k) });
  const action = (id, fn, key) => ({ id, label: () => devLabel(id, key), act: fn });
  const close = { id: 'close', label: () => tr('dev.close'), act: () => Dev.close() };
  const tab = DEV_TABS[clamp(Dev.tab, 0, DEV_TABS.length - 1)];
  if (tab === 'combat') {
    return [
      flag('god', 'god'), flag('oneHit', 'oneHit'), flag('stamina'), flag('rage'), flag('hitbox', 'hitbox'), flag('fps'),
      { id: 'speed', label: () => devLabel('speed', 'speed'), value: () => Dev.speedLabel(), act: () => Dev.setSpeed(Dev.speedI + 1), adjust: (d) => Dev.setSpeed(Dev.speedI + d) },
      // Barbar mitten im Lauf wechseln (die gespeicherte Wahl bleibt unberührt)
      { id: 'hero', label: () => tr('dev.hero'), value: () => tr('hero.' + heroId(g.player.hero) + '.name'), act: () => devHero(1), adjust: (d) => devHero(d) },
      close,
    ];
  }
  if (tab === 'flow') {
    const pickWave = (d) => { Dev.waveSel = ((Dev.waveSel - 1 + d + LAST_WAVE) % LAST_WAVE) + 1; Sfx.select(); };
    const pickBoss = (d) => { Dev.bossSel = (Dev.bossSel + d + BOSS_IDS.length) % BOSS_IDS.length; Sfx.select(); };
    const pickNg = (d) => { Dev.ngSel = (Dev.ngSel + d + NG_MAX + 1) % (NG_MAX + 1); Sfx.select(); };
    const pickRealm = (d) => { Dev.realmSel = (Dev.realmSel + d + DEV_REALMS.length) % DEV_REALMS.length; Sfx.select(); };
    const ngName = (n) => (n > 0 ? tr('hud.ng', { n: fmtInt(n), diff: tr('diff.' + n) }) : tr('diff.0'));
    return [
      action('killAll', () => Dev.killAll(), 'killAll'),
      action('skipWave', () => Dev.skip(), 'skip'),
      action('skipPhase', () => Dev.skipPhase(), 'skip'),
      { id: 'jumpWave', label: () => tr('dev.jumpWave'), value: () => fmtInt(Dev.waveSel), adjust: pickWave, act: () => Dev.jumpWave(Dev.waveSel) },
      { id: 'jumpRealm', label: () => tr('dev.jumpRealm'), value: () => tr('biome.' + DEV_REALMS[Dev.realmSel]), adjust: pickRealm, act: () => Dev.jumpRealm(DEV_REALMS[Dev.realmSel]) },
      { id: 'jumpBoss', label: () => tr('dev.jumpBoss'), value: () => tr('boss.' + BOSS_IDS[Dev.bossSel]), adjust: pickBoss, act: () => Dev.jumpBoss(Dev.bossSel) },
      { id: 'jumpNg', label: () => tr('dev.jumpNg'), value: () => ngName(Dev.ngSel), adjust: pickNg, act: () => Dev.jumpNg(Dev.ngSel) },
      close,
    ];
  }
  if (tab === 'chance') {
    const cycle = (k, n) => (d) => { Dev[k] = (Dev[k] + d + n) % n; Sfx.select(); };
    return [
      { id: 'incident', label: () => tr('dev.incident'), value: () => tr('incident.' + INCIDENT_IDS[Dev.incidentSel]), adjust: cycle('incidentSel', INCIDENT_IDS.length), act: () => Dev.incident(INCIDENT_IDS[Dev.incidentSel]) },
      { id: 'prop', label: () => tr('dev.prop'), value: () => tr('prop.' + PROP_IDS[Dev.propSel]), adjust: cycle('propSel', PROP_IDS.length), act: () => Dev.prop(PROP_IDS[Dev.propSel]) },
      { id: 'affix', label: () => tr('dev.affix'), value: () => tr('affix.' + AFFIX_IDS[Dev.affixSel]), adjust: cycle('affixSel', AFFIX_IDS.length), act: () => Dev.affix(AFFIX_IDS[Dev.affixSel]) },
      // Heimsuchung des laufenden Reichs an/aus (js/hauntings.js)
      { id: 'haunt', label: () => tr('dev.haunt'), value: () => tr('haunt.' + HAUNT_IDS[Dev.hauntSel] + '.name') + ' · ' + onOff(hauntOn(HAUNT_IDS[Dev.hauntSel])), adjust: cycle('hauntSel', HAUNT_IDS.length), act: () => Dev.haunt(HAUNT_IDS[Dev.hauntSel]) },
      // Portale am Abschnittsende: Trugportal an/aus
      { id: 'lie', label: () => tr('dev.lie'), value: () => onOff(!!(g.offer && g.offer.lie)), act: () => Dev.lie(), adjust: () => Dev.lie() },
      { id: 'offer', label: () => tr('dev.offer'), value: () => tr('biome.' + MID_REALMS[Dev.offerSel]), adjust: cycle('offerSel', MID_REALMS.length), act: () => Dev.offer(MID_REALMS[Dev.offerSel]) },
      { id: 'afflict', label: () => tr('dev.afflict'), value: () => tr('hud.state.' + DEV_AFFLICT[Dev.afflictSel]), adjust: cycle('afflictSel', DEV_AFFLICT.length), act: () => Dev.afflict(DEV_AFFLICT[Dev.afflictSel]) },
      close,
    ];
  }
  if (tab === 'might') {
    // Live-Messung für den laufenden Stand: Wellen (Sondergegner zur Hälfte) und Herren
    const m = () => Might.read();
    const num = (x) => fmtDec1(Math.round(x * 10) / 10);
    const info = (id, value, label) => ({ id, label: label || (() => tr('dev.might.' + id)), value });
    return [
      info('p', () => { const r = m(); return r.forced ? tr('dev.might.forced', { p: num(r.P) }) : tr('dev.might.pVal', { p: num(r.P), b: fmtInt(r.boons), w: fmtInt(r.gear), h: num(r.hp) }); }),
      info('ref', () => { const r = m(); return r.ref === null ? tr('dev.might.none') : num(r.ref); }, () => tr('dev.might.ref', { n: fmtInt(absWave()) })),
      info('excess', () => { const r = m(); return r.E === null ? tr('dev.might.none') : (r.E > 0 ? '+' : '') + num(r.E); }),
      info('waves', () => { const f = m().f; return Dev.speedLabel(f.hp) + '  ·  ' + Dev.speedLabel(f.dmg); }),
      info('special', () => { const f = m().f; return Dev.speedLabel(Might.half(f.hp)) + '  ·  ' + Dev.speedLabel(Might.half(f.dmg)); }),
      info('boss', () => { const f = m().f; return Dev.speedLabel(f.bossHp) + '  ·  ' + Dev.speedLabel(f.dmg); }),
      { id: 'log', label: () => tr('dev.might.log'), value: () => tr('dev.might.entries', { n: fmtInt(Might.log().length) }), act: () => Dev.mightExport() },
      { id: 'clear', label: () => tr('dev.might.clear'), act: () => Dev.mightClear() },
      close,
    ];
  }
  if (tab === 'deeds') {
    const pickDeed = (d) => { Dev.deedSel = (Dev.deedSel + d + DEEDS.length) % DEEDS.length; Sfx.select(); };
    const cur = () => DEEDS[clamp(Dev.deedSel, 0, DEEDS.length - 1)];
    return [
      { id: 'deedFire', label: () => tr('dev.deedFire'), value: () => (Deeds.has(cur().id) ? '★ ' : '') + tr('deed.' + cur().id + '.name'), adjust: pickDeed, act: () => Dev.deed(cur().id) },
      action('deedsReset', () => Dev.deedsReset()),
      close,
    ];
  }
  const list = devBoons();
  Dev.boonSel = clamp(Dev.boonSel, 0, list.length - 1);
  const pickBoon = (d) => { Dev.boonSel = (Dev.boonSel + d + list.length) % list.length; Sfx.select(); };
  return [
    action('refill', () => Dev.refill(), 'refill'),
    { id: 'gold', label: () => tr('dev.gold', { n: fmtInt(DEV_GOLD) }), act: () => Dev.gold() },
    action('supplies', () => Dev.supplies()),
    flag('fullShop'),
    action('restock', () => Dev.restock()),
    { id: 'boon', label: () => tr('dev.boon'), value: () => tr('boon.' + list[Dev.boonSel] + '.name'), adjust: pickBoon, act: () => Dev.giveBoon(list[Dev.boonSel]) },
    close,
  ];
};

function updateDev() {
  if (Input.wasPressed(DEV_KEYS.menu)) { Dev.close(); return; }
  const tabClick = Hits.click('devTab');
  if (tabClick) { Dev.tabTo(tabClick.i); return; }
  if (Input.wasPressed(KEYS.bindTab)) { Dev.tabTo(Dev.tab + (Input.wasPressed(['PadLB']) ? -1 : 1)); return; }
  if (menuNav('dev', MENUS.dev()) === 'back') Dev.close();
}
