'use strict';

/* =========================================================
   Statistik („Buch der Gefallenen“, aus dem Hauptmenü): dauerhafte Zähler über alle Läufe.
   Der Menüeintrag erscheint nach dem ersten beendeten Lauf (Tod, Aufgeben oder Sieg).
   Testläufe (g.practice: ?wave=…, ?boss=… usw.) zählen nie.
   Gespeichert wird nur an Haltepunkten (Wellenende, Boss, Lauf-Ende, Hauptmenü, Seite verlassen).
   Zeichnen: drawStats in js/render.js. Texte: stats.* in js/i18n.js.
   ========================================================= */

const STATS_KEY = 'baalbarian.stats';

// Summen über alle Läufe
const STATS_COUNTERS = [
  'runs', 'deaths', 'surrenders', 'clears', 'time', 'throne', 'shatter',
  'kills', 'champions', 'bounties', 'wavesCleared', 'flawless', 'events',
  'perfect', 'whirls', 'smashes', 'potions', 'phoenix', 'undying',
  'goldGained', 'goldSpent', 'bought', 'boons', 'dice',
  'dmgDealt', 'dmgTaken', 'slashes', 'kicks', 'blocks', 'dodges', 'guardsBroken',
  // Aschenacht (Hart) und Baals Traum (Albtraum), seit v0.6.0
  'ashRisen', 'ashDoused', 'boltKills', 'pincers', 'pulses', 'shadows', 'tainted',
  // Champion-Affixe, seit v0.6.2; Zwischenfälle und Baals Wette, seit v0.6.3
  'affixChamps', 'incidents', 'wraiths', 'wagers', 'wagersWon', 'propKills',
  // Eigenheiten der Barbaren, seit v0.6.6
  'ripostes', 'lunges', 'shieldsCleaved', 'ironWill', 'riftHits',
  // Vesh'kar, seit v0.7.0
  'hexBursts', 'wards',
  // Rhazka, seit v0.7.1
  'drills', 'impales', 'bleedKills',
  // Zerbrochene Reiche, seit v0.7.3
  'soulsLocked', 'ratsCrushed',
  // Portale und Ballwechsel, seit v0.7.9
  'lies', 'portalDice', 'rallies',
  // Ruhmestaten, seit v0.8.14: Geschosse zum Absender zurückgetreten
  'kicksBack',
  // Endloser Abstieg, seit v0.9.0: Abstiege, Baals Stürze im Abstieg, angenommene Flüche, gezahlte Zehnte, Abgrundsegen
  'descents', 'endlessBaal', 'cursesBorne', 'tithes', 'abyssBoons',
  // Blutadel, seit v0.9.4: Affix-Fähigkeiten von Champions mit Tritt oder Erdspalter unterbrochen;
  // seit v0.9.6: Schwergewichte im Zorn gefällt; seit v0.9.7: Champion-Hauptleute gefällt; seit v0.9.8: Schattentribunale überstanden
  'affixBreaks', 'wrathKills', 'captains', 'tribunals',
];
// Seiten im Bestiarium und bei den Bossen: die alten Reiche, dann die Zerbrochenen Reiche paarweise nach Update
// ('dream' = Baals Traum mit dem Schattenbarbaren, nur im Bestiarium)
const STATS_PAGES = [
  ['ruins', 'forest', 'swamp', 'cave', 'hell', 'dream'],
  ['graveyard', 'blight', 'shore', 'field'],
  ['pass', 'desert', 'lair', 'spire'],
];
// gültiger Pfad-Schlüssel: drei verschiedene mittlere Reiche, mit '>' verbunden
const statsPathKey = (list) => (Array.isArray(list) && list.length === 3 && new Set(list).size === 3 && list.every((id) => MID_REALMS.includes(id)) ? list.join('>') : null);
// Kampfkunst je Barbar: unter der Barbaren-Tabelle (drawStatsHeroes in js/render.js)
const STATS_HERO_ARTS = [
  { col: 0, group: 'artSword', rows: [
    { id: 'ripostes', val: (S) => S.c.ripostes },
    { id: 'lunges', val: (S) => S.c.lunges },
  ] },
  { col: 1, group: 'artAxe', rows: [
    { id: 'shieldsCleaved', val: (S) => S.c.shieldsCleaved },
    { id: 'ironWill', val: (S) => S.c.ironWill },
    { id: 'riftHits', val: (S) => S.c.riftHits },
  ] },
  { col: 2, group: 'artStaff', rows: [
    { id: 'hexBursts', val: (S) => S.c.hexBursts },
    { id: 'wards', val: (S) => S.c.wards },
  ] },
  { col: 3, group: 'artClaw', rows: [
    { id: 'impales', val: (S) => S.c.impales },
    { id: 'bleedKills', val: (S) => S.c.bleedKills },
  ] },
];
// Bestwerte (größer ist besser); fastestClear: kleiner ist besser, 0 = noch keiner
const STATS_BESTS = ['score', 'wave', 'combo', 'runKills', 'runPerfect', 'runTime', 'ng', 'clearsInRun', 'bigHit', 'whirlKills',
  'endlessWave', 'endlessCircle'];   // Endloser Abstieg: tiefste (durchgehende) Welle, tiefster Kreis
const STATS_BOSS = ['fights', 'kills', 'deaths', 'best'];
const STATS_FOE = ['kills', 'champs', 'slew'];   // slew = hat den Barbaren getötet
// tribunals: Schattentribunale (seit v0.9.8); deep: tiefster Kreis im Endlosen Abstieg (Siegesmal, seit v0.9.12).
// Dazu je Barbar baal = [Normal, Hart, Albtraum]: Baal-Stürze je Stufe (Siegel auf der Barbarenkarte, heroSeals)
const STATS_HERO = ['runs', 'wins', 'kills', 'best', 'time', 'tribunals', 'deep'];

const Stats = (function () {
  const num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
  const zeros = (ids) => Object.fromEntries(ids.map((id) => [id, 0]));

  function fresh() {
    return {
      v: 1, unlocked: false, legacy: false, since: new Date().toISOString(),
      seals: true,          // Siegel je Barbar schon aus Ruhmeshalle und Abgrund-Tafel nachgetragen (sealMigrate)
      c: zeros(STATS_COUNTERS),
      best: { ...zeros(STATS_BESTS), fastestClear: 0 },
      boss: Object.fromEntries(BOSS_IDS.map((id) => [id, zeros(STATS_BOSS)])),
      hero: Object.fromEntries(HERO_IDS.map((id) => [id, { ...zeros(STATS_HERO), baal: [0, 0, 0] }])),
      foe: Object.fromEntries(Object.keys(ENEMY_TYPES).map((id) => [id, zeros(STATS_FOE)])),
      biome: zeros(BIOMES.map((b) => b.id)),               // Tode je Abschnitt
      ev: zeros(Object.keys(WAVE_EVENTS)),                 // überstandene Ereignis-Wellen je Art
      baal: [0, 0, 0],                                     // Siege über Baal je Stufe (Normal, Hart, Albtraum)
      // Zerbrochene Reiche (seit v0.7.9): Betretungen je mittlerem Reich, vollständige Pfade, Bossiege je Barbar und Reich
      realm: zeros(MID_REALMS),
      paths: {},
      heroRealm: Object.fromEntries(HERO_IDS.map((id) => [id, zeros(MID_REALMS)])),
      haunt: zeros(HAUNT_IDS),                             // Blutadel (seit v0.9.9): Heimsuchungen bis zum Herrn überstanden
    };
  }

  // gespeicherten Stand bereinigen: unbekannte Schlüssel und kaputte Zahlen fallen weg
  function clean(s) {
    const out = fresh();
    if (!s || typeof s !== 'object') return null;
    out.unlocked = s.unlocked === true;
    out.legacy = s.legacy === true;
    if (typeof s.since === 'string' && !isNaN(Date.parse(s.since))) out.since = new Date(s.since).toISOString();
    const take = (dst, src, ids) => { if (src && typeof src === 'object') for (const id of ids) dst[id] = num(src[id]); };
    take(out.c, s.c, STATS_COUNTERS);
    take(out.best, s.best, STATS_BESTS.concat(['fastestClear']));
    for (const id of BOSS_IDS) take(out.boss[id], s.boss && s.boss[id], STATS_BOSS);
    for (const id of HERO_IDS) {
      const h = s.hero && s.hero[id];
      take(out.hero[id], h, STATS_HERO);
      if (h && Array.isArray(h.baal)) out.hero[id].baal = out.hero[id].baal.map((_, i) => num(h.baal[i]));
    }
    out.seals = s.seals === true;
    // v0.8.6: der Kriegstrommler ersetzt das Kadaverross – dessen Zähler gehen auf ihn über
    if (s.foe && typeof s.foe === 'object' && s.foe.carrion && !s.foe.wardrummer) s.foe.wardrummer = s.foe.carrion;
    for (const id of Object.keys(out.foe)) take(out.foe[id], s.foe && s.foe[id], STATS_FOE);
    take(out.biome, s.biome, Object.keys(out.biome));
    take(out.ev, s.ev, Object.keys(out.ev));
    if (Array.isArray(s.baal)) out.baal = out.baal.map((_, i) => num(s.baal[i]));
    // Stand von vor v0.7.9 ohne Reichszähler: ein Reich, dessen Boss bekämpft wurde, gilt als betreten
    if (s.realm && typeof s.realm === 'object') take(out.realm, s.realm, MID_REALMS);
    else for (const id of MID_REALMS) if (out.boss[id] && out.boss[id].fights + out.boss[id].kills + out.boss[id].deaths > 0) out.realm[id] = 1;
    if (s.paths && typeof s.paths === 'object') {
      for (const [k, v] of Object.entries(s.paths)) if (statsPathKey(k.split('>')) && num(v) > 0) out.paths[k] = num(v);
    }
    for (const id of HERO_IDS) take(out.heroRealm[id], s.heroRealm && s.heroRealm[id], MID_REALMS);
    take(out.haunt, s.haunt, HAUNT_IDS);
    return out;
  }

  // Altstand ohne Statistik: freischalten und Bestwerte aus Ruhmeshalle und Rekord übernehmen; Summen zählen ab jetzt
  function migrate() {
    const s = fresh();
    const hs = num(Store.get('baalbarian.highscore', 0)), bw = num(Store.get('baalbarian.bestwave', 0));
    const trueEnd = Store.get('baalbarian.trueEnd', null);
    const list = Scores.list;
    if (!list.length && !hs && !trueEnd) return s;
    s.unlocked = true; s.legacy = true;
    s.best.score = Math.max(hs, Scores.best());
    s.best.wave = Math.max(bw, Scores.bestWave());
    for (const e of list) {
      s.best.combo = Math.max(s.best.combo, num(e.combo));
      s.best.runKills = Math.max(s.best.runKills, num(e.kills));
      s.best.clearsInRun = Math.max(s.best.clearsInRun, num(e.clears));
      if (e.hero && s.hero[e.hero]) s.hero[e.hero].best = Math.max(s.hero[e.hero].best, e.score);
    }
    // erreichte NG+-Stufe: gespeichertes Erbe bzw. wahres Ende (nur nach Baal in NG+2)
    const ngs = Store.get('baalbarian.ngStart', null);
    if (ngs && typeof ngs === 'object') for (let n = 1; n <= NG_MAX; n++) if (ngs[n]) s.best.ng = Math.max(s.best.ng, n);
    if (trueEnd === 'throne' || trueEnd === 'shatter') s.best.ng = NG_MAX;
    return s;
  }

  /* Siegesmal (seit v0.9.12): Siegel je Barbar und Stufe nachtragen, so gut es geht – nur erhöhen, nie senken.
     Ruhmeshalle: clears ≥ 1 / 2 / 3 bzw. ein wahres Ende ergeben Normal / Hart / Albtraum (ein Erbe-Start zählt die
     übersprungenen Stufen mit); Abgrund-Tafel: tiefster Kreis; ein Barbar mit Siegen, aber ohne Siegel, bekommt Normal. */
  function sealMigrate(d) {
    for (const e of Scores.list) {
      const h = e.hero && d.hero[e.hero];
      if (!h) continue;
      const n = e.ending ? NG_MAX + 1 : Math.min(NG_MAX + 1, num(e.clears));
      for (let i = 0; i < n; i++) h.baal[i] = Math.max(h.baal[i], 1);
    }
    for (const e of Scores.endless.list) {
      const h = e.hero && d.hero[e.hero];
      if (h) h.deep = Math.max(h.deep, num(e.circle));
    }
    for (const id of HERO_IDS) {
      const h = d.hero[id];
      if (h.wins > 0 && !h.baal.some((n) => n > 0)) h.baal[0] = 1;
    }
    d.seals = true;
  }

  // wahres Ende schon vor der Statistik gewählt: mindestens einmal gezählt (sonst bliebe die Zeile verborgen)
  function countTrueEnd() {
    const trueEnd = Store.get('baalbarian.trueEnd', null);
    if ((trueEnd === 'throne' || trueEnd === 'shatter') && !data.c[trueEnd]) { data.c[trueEnd] = 1; Store.set(STATS_KEY, data); }
  }

  const stored = Store.get(STATS_KEY, null);
  let data = clean(stored);
  let dirty = false;
  if (!data) { data = migrate(); sealMigrate(data); Store.set(STATS_KEY, data); }
  else if (!data.seals) { sealMigrate(data); Store.set(STATS_KEY, data); }
  countTrueEnd();

  // Statistik leeren (Optionen → Fortschritt zurücksetzen, js/menu.js) – ohne migrate(),
  // sonst kämen die Bestwerte aus der Ruhmeshalle zurück
  function reset() {
    data = fresh();
    dirty = false;
    Store.set(STATS_KEY, data);
    countTrueEnd();
  }

  // Testläufe zählen nie (g gibt es erst ab js/game.js – gezählt wird nur zur Laufzeit)
  const live = () => typeof g !== 'undefined' && !g.practice;
  const touch = () => { dirty = true; };

  // Ruhmestaten (js/deeds.js): Zähler-Taten, die diesen Wert beobachten, gleich prüfen
  function add(id, n = 1) {
    if (!live() || !n) return;
    data.c[id] = (data.c[id] || 0) + n;
    touch();
    Deeds.check(id);
  }
  function max(id, v) {
    if (!live() || !(v > data.best[id])) return;
    data.best[id] = v;
    touch();
    Deeds.check(id);
  }
  function heroAdd(field, n = 1) {
    if (!live()) return;
    const h = data.hero[heroId(g.player.hero)];
    h[field] += n;
    touch();
  }

  function flush() {
    if (!dirty) return;
    dirty = false;
    Store.set(STATS_KEY, data);
  }

  /* Stand aus einer Export-Datei übernehmen (Ruhmeshalle, js/highscores.js). Je Wert gilt der höhere Stand –
     nicht die Summe –, damit dieselbe Datei beim zweiten Import nichts doppelt zählt.
     „Kleiner ist besser“ (Bestzeiten): der kleinste Wert > 0. Rückgabe: true, wenn ein gültiger Stand vorlag. */
  function merge(raw) {
    if (!raw || typeof raw !== 'object' || !raw.c) return false;   // alte Dateien ohne Statistik
    const s = clean(raw);
    const hi = (dst, src) => { for (const k of Object.keys(dst)) dst[k] = Math.max(dst[k], src[k] || 0); };
    const lo = (a, b) => (a && b ? Math.min(a, b) : a || b);
    hi(data.c, s.c);
    const fast = lo(data.best.fastestClear, s.best.fastestClear);
    hi(data.best, s.best);
    data.best.fastestClear = fast;
    for (const id of Object.keys(data.boss)) {
      const best = lo(data.boss[id].best, s.boss[id].best);
      hi(data.boss[id], s.boss[id]);
      data.boss[id].best = best;
    }
    for (const id of Object.keys(data.hero)) {
      const baal = data.hero[id].baal.map((n, i) => Math.max(n, s.hero[id].baal[i]));
      hi(data.hero[id], s.hero[id]);
      data.hero[id].baal = baal;
    }
    sealMigrate(data);   // eingelesene Ruhmeshalle: ihre Siegel gleich mit nachtragen
    for (const id of Object.keys(data.foe)) hi(data.foe[id], s.foe[id]);
    hi(data.biome, s.biome);
    hi(data.ev, s.ev);
    data.baal = data.baal.map((n, i) => Math.max(n, s.baal[i]));
    hi(data.realm, s.realm);
    for (const [k, v] of Object.entries(s.paths)) data.paths[k] = Math.max(data.paths[k] || 0, v);
    for (const id of Object.keys(data.heroRealm)) hi(data.heroRealm[id], s.heroRealm[id]);
    data.unlocked = data.unlocked || s.unlocked;
    data.legacy = data.legacy && s.legacy;
    if (Date.parse(s.since) < Date.parse(data.since)) data.since = s.since;
    dirty = true;
    flush();
    return true;
  }

  return {
    get data() { return data; },
    unlocked: () => data.unlocked,
    // nichts gezählt (Zurücksetzen-Menü: Eintrag gedimmt)
    empty: () => !data.unlocked && !data.c.runs,
    merge, reset,
    add, max, heroAdd, flush,

    // Spielzeit im Kampf (läuft mit g.runTime)
    tick(dt) {
      if (!live()) return;
      data.c.time += dt;
      data.hero[heroId(g.player.hero)].time += dt;
      touch();
    },
    // neuer Lauf (nicht beim Fortsetzen am Runenstein)
    runStart() {
      add('runs');
      if (g.mode === 'endless') add('descents');
      heroAdd('runs');
    },
    // Endloser Abstieg: Baal gestürzt (Kreis vollendet) bzw. ein neuer Kreis betreten
    circleCleared() {
      if (!live()) return;
      add('endlessBaal');
    },
    circleReached(c) {
      if (!live()) return;
      max('endlessCircle', c);
      const h = data.hero[heroId(g.player.hero)];
      if (c > h.deep) { h.deep = c; touch(); }
      Deeds.check();
    },
    killed(e) {
      add('kills');
      heroAdd('kills');
      if (e.elite) add('champions');
      if (e.affixes) add('affixChamps');
      if (e.bounty && !e.wraith) add('bounties');
      const f = live() && data.foe[e.type];
      if (f) { f.kills++; if (e.elite) f.champs++; }
    },
    // ausgeteilter Schaden (Gegner und Bosse) samt größtem Einzeltreffer
    hit(dmg) {
      if (!(dmg > 0)) return;
      add('dmgDealt', dmg);
      max('bigHit', Math.round(dmg));
    },
    hurt(n) { if (n > 0) add('dmgTaken', n); },
    whirlEnd(kills) { max('whirlKills', kills); },
    bossFight(id) {
      if (!live() || !data.boss[id]) return;
      data.boss[id].fights++;
      touch();
    },
    // überstandene Ereignis-Welle
    event(id) {
      if (!live() || !(id in data.ev)) return;
      data.c.events++;
      data.ev[id]++;
      touch();
      Deeds.check();
    },
    bossKill(id, time) {
      if (!live() || !data.boss[id]) return;
      const b = data.boss[id];
      b.kills++;
      if (time > 0 && (!b.best || time < b.best)) b.best = time;
      if (id in data.realm) data.heroRealm[heroId(g.player.hero)][id]++;   // liebstes Reich des Barbaren
      touch(); flush();
      Deeds.check();
    },
    // mittleres Reich betreten (Portalwahl)
    realm(id) {
      if (!live() || !(id in data.realm)) return;
      data.realm[id]++;
      touch();
      Deeds.check();
    },
    // Heimsuchung bis zum Herrn des Reichs überstanden (hauntCleared, js/hauntings.js)
    haunt(id) {
      if (!live() || !(id in data.haunt)) return;
      data.haunt[id]++;
      touch();
      Deeds.check();
    },
    // Durchgang erreicht das Höllengemäuer: sein Pfad aus drei mittleren Reichen zählt
    path(list) {
      const k = statsPathKey(list);
      if (!live() || !k) return;
      data.paths[k] = (data.paths[k] || 0) + 1;
      touch();
    },
    // Baal gefallen: Durchlauf vollendet; schnellster Durchlauf nur für Läufe, die in Normal begannen (erster Abspann des Laufs)
    cleared() {
      if (!live()) return;
      add('clears');
      heroAdd('wins');
      data.baal[clamp(g.ng, 0, 2)]++;
      data.hero[heroId(g.player.hero)].baal[clamp(g.ng, 0, 2)]++;   // Siegel des Barbaren auf dieser Stufe
      if (g.clears === 1 && g.runTime > 0 && (!data.best.fastestClear || g.runTime < data.best.fastestClear)) data.best.fastestClear = g.runTime;
      max('clearsInRun', g.clears);
      flush();
      Deeds.check();
    },
    // Lauf vorbei: kind = 'death' | 'surrender' | 'victory'; Bestwerte übernehmen, Menüeintrag freischalten
    runEnded(kind) {
      if (!live()) return;
      if (kind === 'death') add('deaths');
      else if (kind === 'surrender') add('surrenders');
      if (kind !== 'victory') {
        const inBoss = g.stage === 'boss' && g.boss && data.boss[g.boss.id];
        if (inBoss) data.boss[g.boss.id].deaths++;
        else if (g.lastFoe && data.foe[g.lastFoe]) data.foe[g.lastFoe].slew++;   // Todesursache: letzter Treffer eines Gegners
        if (g.biome in data.biome) data.biome[g.biome]++;
      }
      max('score', g.score);
      if (g.mode !== 'endless') max('wave', g.wave);   // Endloser Abstieg: eigener Rekord (endlessWave)
      else { max('endlessWave', absWave()); max('endlessCircle', g.circle); }
      max('combo', g.bestMult);
      max('runKills', g.kills);
      max('runPerfect', g.perfectBlocks);
      max('runTime', g.runTime);
      max('clearsInRun', g.clears);
      const h = data.hero[heroId(g.player.hero)];
      h.best = Math.max(h.best, g.score);
      if (g.mode === 'endless') h.deep = Math.max(h.deep, g.circle);   // Siegesmal: tiefster Kreis des Barbaren
      data.unlocked = true;
      touch(); flush();
      Deeds.check();
    },
  };
})();

// Haltepunkt beim Verlassen oder Verstecken der Seite
window.addEventListener('pagehide', () => Stats.flush());
document.addEventListener('visibilitychange', () => { if (document.hidden) Stats.flush(); });

/* ---------- Reiter und Zeilen ----------
   Reiter: groups = Werte in zwei Spalten, table = eigene Tabelle (Bosse, Barbaren).
   Zeile: val(S) aus S = Stats.data; fmt: int | time | combo | diff | of (x / r.of) | realm (Reichsname).
   pages = Zahl der Seiten (Bestiarium, Bosse: STATS_PAGES), rh = Zeilenhöhe der Gruppen (Standard 22) */
/* ---------- Sagen (Reiter „SAGEN“, drawStatsLore in js/render.js; Texte lore.* in js/i18n.js) ----------
   Kein eigener Speicher: Jeder Eintrag öffnet sich über eine Prüffunktion auf dem Stand S = Stats.data.
   Wer später eine zweite Quelle braucht (Sagenfragmente der Blutsaga), hängt sie hier mit „||“ an.
     realm: Reich betreten (Ruinen immer) · foe: wie im Bestiarium · lord: dem Herrn begegnet (sein Name erscheint)
     boss: Herr bezwungen (seine Sage erscheint) · hero: ein Lauf mit dem Barbaren · abyss(i): Absatz i des Abgrunds */
const lorePages = () => REALM_IDS.concat(['heroes', 'abyss']);
const LORE_ABYSS = [1, 2, 4, 8];   // Absatz i ab diesem Kreis; der erste, sobald ein Abstieg gezählt ist
const Lore = {
  foe: (S, type) => { const f = S.foe[type]; return !!f && (f.kills > 0 || f.slew > 0); },
  lord: (S, id) => { const b = S.boss[id]; return !!b && (b.fights > 0 || b.kills > 0 || b.deaths > 0); },
  boss: (S, id) => !!S.boss[id] && S.boss[id].kills > 0,
  realm: (S, id) => id === 'ruins' || S.biome[id] > 0 || S.realm[id] > 0 || Lore.lord(S, id) || ROLES.some((r) => Lore.foe(S, BIOME[id].roster[r])),
  hero: (S, id) => !!S.hero[id] && S.hero[id].runs > 0,
  abyss: (S, i) => S.c.descents > 0 && (i === 0 || S.best.endlessCircle >= LORE_ABYSS[i]),
};

const STATS_TABS = [
  { id: 'chronicle', rh: 20, groups: [
    { col: 0, group: 'runs', rows: [
      { id: 'runs', val: (S) => S.c.runs },
      { id: 'deaths', val: (S) => S.c.deaths },
      { id: 'surrenders', val: (S) => S.c.surrenders },
      { id: 'clears', val: (S) => S.c.clears },
      { id: 'time', fmt: 'time', val: (S) => S.c.time },
      // wahres Ende: erst sichtbar, wenn es einmal gewählt wurde (verrät es nicht vorab)
      { id: 'throne', val: (S) => S.c.throne, show: (S) => S.c.throne > 0 },
      { id: 'shatter', val: (S) => S.c.shatter, show: (S) => S.c.shatter > 0 },
    ] },
    { col: 1, group: 'records', rows: [
      { id: 'score', val: (S) => S.best.score },
      { id: 'wave', val: (S) => S.best.wave },
      { id: 'combo', fmt: 'combo', val: (S) => S.best.combo },
      { id: 'runKills', val: (S) => S.best.runKills },
      { id: 'runPerfect', val: (S) => S.best.runPerfect },
      { id: 'runTime', fmt: 'time', val: (S) => S.best.runTime },
      { id: 'fastestClear', fmt: 'time', val: (S) => S.best.fastestClear },
      { id: 'clearsInRun', val: (S) => S.best.clearsInRun },
      { id: 'ng', fmt: 'diff', val: (S) => S.best.ng },
    ] },
    // Zerbrochene Reiche: wie viele der elf mittleren Reiche je betreten, Trugportale, Portal-Würfel
    { col: 0, group: 'realms', rows: [
      { id: 'realmsEntered', fmt: 'of', of: MID_REALMS.length, val: (S) => MID_REALMS.filter((id) => S.realm[id] > 0).length },
      { id: 'lies', val: (S) => S.c.lies },
      { id: 'portalDice', val: (S) => S.c.portalDice },
    ] },
  ] },
  { id: 'combat', rh: 18, groups: [
    { col: 0, group: 'slaughter', rows: [
      { id: 'kills', val: (S) => S.c.kills },
      { id: 'champions', val: (S) => S.c.champions },
      { id: 'affixChamps', val: (S) => S.c.affixChamps },
      { id: 'bounties', val: (S) => S.c.bounties },
      { id: 'wavesCleared', val: (S) => S.c.wavesCleared },
      { id: 'flawless', val: (S) => S.c.flawless },
      { id: 'dmgDealt', val: (S) => S.c.dmgDealt },
      { id: 'bigHit', val: (S) => S.best.bigHit },
      { id: 'whirlKills', val: (S) => S.best.whirlKills },
    ] },
    { col: 1, group: 'art', rows: [
      { id: 'slashes', val: (S) => S.c.slashes },
      { id: 'kicks', val: (S) => S.c.kicks },
      { id: 'kicksBack', val: (S) => S.c.kicksBack },
      { id: 'blocks', val: (S) => S.c.blocks },
      { id: 'perfect', val: (S) => S.c.perfect },
      { id: 'dodges', val: (S) => S.c.dodges },
      { id: 'guardsBroken', val: (S) => S.c.guardsBroken },
      { id: 'whirls', val: (S) => S.c.whirls },
      { id: 'smashes', val: (S) => S.c.smashes },
      { id: 'dmgTaken', val: (S) => S.c.dmgTaken },
    ] },
    // Kniffe der neuen Bosse: Azhuls Seele ausgesperrt, Ratten zerquetscht, Malakars Barriere per Ballwechsel gebrochen
    { col: 1, group: 'tactics', rows: [
      { id: 'soulsLocked', val: (S) => S.c.soulsLocked },
      { id: 'ratsCrushed', val: (S) => S.c.ratsCrushed },
      { id: 'rallies', val: (S) => S.c.rallies },
    ] },
  ] },
  { id: 'bestiary', table: 'foe', pages: STATS_PAGES.length },
  // Sagen (seit v0.9.2): eine Seite je Reich, dann die Barbaren und der Abgrund
  { id: 'lore', table: 'lore', get pages() { return lorePages().length; } },
  { id: 'fate', table: 'fate' },
  { id: 'bosses', table: 'boss', pages: STATS_PAGES.length },
  { id: 'heroes', table: 'hero' },
  // Regeln der NG+-Stufen: Aschenacht (Hart) und Baals Traum (Albtraum)
  { id: 'ngplus', groups: [
    { col: 0, group: 'ash', rows: [
      { id: 'ashRisen', val: (S) => S.c.ashRisen },
      { id: 'ashDoused', val: (S) => S.c.ashDoused },
      { id: 'boltKills', val: (S) => S.c.boltKills },
      { id: 'pincers', val: (S) => S.c.pincers },
    ] },
    { col: 1, group: 'dream', rows: [
      { id: 'pulses', val: (S) => S.c.pulses },
      { id: 'shadows', val: (S) => S.c.shadows },
      { id: 'tainted', val: (S) => S.c.tainted },
    ] },
    // Endloser Abstieg (in der Chronik ist kein Platz mehr): erst nach dem ersten Abstieg sichtbar
    { col: 1, group: 'descent', show: (S) => S.c.descents > 0, rows: [
      { id: 'descents', val: (S) => S.c.descents },
      { id: 'endlessWave', val: (S) => S.best.endlessWave },
      { id: 'endlessCircle', fmt: 'roman', val: (S) => S.best.endlessCircle },
      { id: 'endlessBaal', val: (S) => S.c.endlessBaal },
      { id: 'cursesBorne', val: (S) => S.c.cursesBorne },
      { id: 'tithes', val: (S) => S.c.tithes },
    ] },
  ] },
  { id: 'spoils', groups: [
    { col: 0, group: 'gold', rows: [
      { id: 'goldGained', val: (S) => S.c.goldGained },
      { id: 'goldSpent', val: (S) => S.c.goldSpent },
      { id: 'bought', val: (S) => S.c.bought },
    ] },
    // Zufall in den Wellen (docs/zufalls-wellen.md §7)
    { col: 0, group: 'chance', rows: [
      { id: 'incidents', val: (S) => S.c.incidents },
      { id: 'wraiths', val: (S) => S.c.wraiths },
      { id: 'wagers', val: (S) => S.c.wagers },
      { id: 'wagersWon', val: (S) => S.c.wagersWon },
      { id: 'propKills', val: (S) => S.c.propKills },
    ] },
    { col: 1, group: 'blood', rows: [
      { id: 'boons', val: (S) => S.c.boons },
      { id: 'dice', val: (S) => S.c.dice },
      { id: 'potions', val: (S) => S.c.potions },
      { id: 'phoenix', val: (S) => S.c.phoenix },
      { id: 'undying', val: (S) => S.c.undying },
      // Abgrundsegen (Endloser Abstieg): erst sichtbar, wenn einer genommen wurde
      { id: 'abyssBoons', val: (S) => S.c.abyssBoons, show: (S) => S.c.abyssBoons > 0 },
    ] },
  ] },
];

// Schlüssel mit dem größten Wert (> 0), sonst null – „häufigster Todesort“, „ärgster Feind“
function statsTop(obj, val = (v) => v) {
  let best = null, n = 0;
  for (const k of Object.keys(obj)) if (val(obj[k]) > n) { n = val(obj[k]); best = k; }
  return best;
}

// Wert als Text; 0 → „–“ (die Stufe „Normal“ ist ein echter Wert)
function statsFmt(fmt, v, r) {
  if (fmt === 'diff') return tr('diff.' + clamp(Math.round(v), 0, NG_MAX));
  if (fmt === 'realm') return v && BIOME[v] ? tr('biome.' + v) : tr('status.none');
  if (fmt === 'of') return v ? tr('stats.of', { n: fmtInt(v), of: fmtInt(r.of) }) : tr('status.none');
  if (!v || (fmt === 'combo' && v <= 1)) return tr('status.none');
  if (fmt === 'time') return fmtTime(v);
  if (fmt === 'roman') return roman(v);
  if (fmt === 'combo') return '×' + fmtDec1(v);
  return fmtInt(v);
}

/* ---------- Öffnen & Bedienung ---------- */
function openStats() {
  Sfx.select();
  Stats.flush();
  g.statsTab = g.statsTab || 0;      // der Reiter bleibt vom letzten Öffnen
  g.statsPage = g.statsPage || 0;    // ebenso die Seite (Bestiarium, Bosse)
  setState('STATS');
}

function statsTabTo(i) {
  const n = STATS_TABS.length;
  i = (i + n) % n;
  if (i === g.statsTab) return;
  g.statsTab = i;
  g.statsPage = 0;
  Sfx.select();
}

// Seite blättern (nur Reiter mit pages); am Ende geht es wieder von vorn los
function statsPageTo(i) {
  const n = STATS_TABS[g.statsTab].pages || 1;
  if (n < 2) return;
  i = (i + n) % n;
  if (i === g.statsPage) return;
  g.statsPage = i;
  Sfx.select();
}

function updateStats() {
  // Fußzeile wie in der Ruhmeshalle: E exportiert, I importiert (dieselbe Datei: Ruhmeshalle + Statistik)
  const link = Hits.click('statsLinks');
  const id = link ? link.id
    : Input.wasPressed(KEYS.exportScores) ? 'export'
    : Input.wasPressed(KEYS.importScores) ? 'import' : null;
  if (id === 'export') {
    Scores.exportFile();
    g.toast = { text: tr('toast.exported'), t: 1.8 };
    return;
  }
  if (id === 'import') {
    Input.reset();
    Scores.importFile(importDone);   // js/game.js – neue Werte erscheinen sofort im Bildschirm
    return;
  }
  // zurück ins Hauptmenü (Auswahl bleibt auf „Statistik“): ESC / B, Rechtsklick oder Link
  if (id === 'back' || Input.wasPressed(KEYS.back) || Input.wasPressed(KEYS.start) || Input.wasPressed(['Mouse2'])) {
    Sfx.select();
    setState('TITLE');
    return;
  }
  const tabClick = Hits.click('statsTab');
  if (tabClick) { statsTabTo(tabClick.i); return; }
  const pageClick = Hits.click('statsPage');
  if (pageClick) { statsPageTo(g.statsPage + (pageClick.id === 'prev' ? -1 : 1)); return; }
  if (navPressed('Up')) { statsPageTo(g.statsPage - 1); return; }
  if (navPressed('Down')) { statsPageTo(g.statsPage + 1); return; }
  if (navPressed('Left') || Input.wasPressed(['WheelUp'])) { statsTabTo(g.statsTab - 1); return; }
  if (navPressed('Right') || Input.wasPressed(['WheelDown'])) { statsTabTo(g.statsTab + 1); return; }
  if (Input.wasPressed(KEYS.bindTab)) statsTabTo(g.statsTab + (Input.wasPressed(['PadLB']) ? -1 : 1));
}
