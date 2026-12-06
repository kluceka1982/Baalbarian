'use strict';

/* =========================================================
   Ruhmestaten (Achievements, ab v0.8.14) – Konzept: docs/ruhmestaten.md
   93 Taten in 10 Gruppen, je Rang Bronze / Silber / Gold. Belohnungen sind nur Kosmetik:
   Beinamen (Ruhmeshalle) und drei Paletten je Barbar (Knochenweiß, Blutgold, Abgrund; js/mastery.js).
   Die Gruppe „Der Abgrund“ (Endloser Abstieg, ab v0.9.0) bleibt verhüllt, bis der erste Abstieg geendet hat
   (deedCats). Im Abstieg zählen die Zähler-Taten mit, die an einen Durchgang der Blutarena gebundenen
   Ereignis-Taten (Geizkragen, Asket, verdorbener Baal, Wanderer) nicht. Lohn der Tiefe: tiefster je erreichter
   Kreis (data.deep) für Abgrund-Siegel, Palette „Abgrund“ (DEPTH_REWARD, js/config.js).

   Zwei Arten von Taten:
     – Zähler-Taten (val + goal): lesen das Buch der Gefallenen (Stats.data) bzw. die Meisterschaft.
       Eigene Summen gibt es nicht. Stats.add / Stats.max rufen Deeds.check(id) auf (watch = Zähler),
       die groben Haltepunkte (Boss, Ereignis, Laufende …) Deeds.check() für alle.
     – Ereignis-Taten: Deeds.on(ereignis, …) aus dem Spielcode, mit dem Laufzustand g.deedRun.
   Testläufe zählen nie (g.practice; Dev-Cheats machen jeden Lauf dazu). Die Statistik kennt ohnehin
   nur echte Läufe, darum dürfen Zähler-Taten jederzeit geprüft werden.

   Laufzustand g.deedRun (Deeds.runStart, im Runenstein gesichert: Deeds.saveRun / Deeds.resume):
     je Durchlauf: bought, potion, tainted (startNewGamePlus leert sie)
     je Lauf: revived (vom Runenstein nach dem Tod weiter – verwirkt Geizkragen und Asket), flawless, perfect, pulse, lie
     je Abstieg: baal (Stürze Baals), broke (Fluchbrecher benutzt), tithed (Baals Zehnt gezahlt)
     je Bosskampf: boss = { id, startHp, hurt, skulls, grabbed, poisoned, frozen, risen, burst, stalls, decoy, sword, swordHurt, snap }
     je Welle: ash (ein Aschegänger stieg auf)

   Speicher: baalbarian.deeds = { v: 2, done: { id: isoDatum }, retro: [ids], title: id | null, deep: tiefster Kreis,
     gold: Blutgold mit der alten Schwelle freigeschaltet (Speicherstände v: 1 mit mindestens DEED_GOLD_OLD Taten) }
   Zeichnen: drawDeeds und die Plakette im HUD in js/render.js. Texte: deeds.*, deed.* in js/i18n.js.
   ========================================================= */

const DEEDS_KEY = 'baalbarian.deeds';
const DEED_CATS = ['path', 'lords', 'art', 'omens', 'gold', 'heroes', 'ash', 'realms', 'abyss', 'secrets'];
// sichtbare Reiter: „Der Abgrund“ erst, wenn ein Abstieg geendet hat (Buch der Gefallenen: tiefste Welle im Abstieg)
const deedCats = () => DEED_CATS.filter((id) => id !== 'abyss' || Stats.data.best.endlessWave > 0);
const deedShown = (d) => d.cat !== 'abyss' || Stats.data.best.endlessWave > 0;
const DEED_RANKS = ['bronze', 'silver', 'gold'];
const DEED_POP_DUR = 3.5;      // so lange steht die Plakette im Kampf (s)
const DEED_GOLD_PAL = 46;      // so viele Taten schalten die Palette Blutgold frei (die Hälfte, abgerundet)
const DEED_GOLD_OLD = 35;      // Schwelle bis v0.9.12: wer sie mit einem älteren Speicherstand (v: 1) erreicht hat, behält Blutgold (data.gold)

// höchster Meistergrad aller Barbaren (gespeicherte EP, nie der Testgrad ?mastery=…)
const deedTopRank = () => Math.max(...HERO_IDS.map((h) => Mastery.rankOf(Mastery.xp(h))));
const deedBossWins = (S) => BOSS_IDS.filter((id) => S.boss[id].kills > 0).length;
// Omendeuter zählt nur Ereignisse, die es auf jeder Stufe gibt (ohne WAVE_EVENTS[id].ng) – spätere NG+-Ereignisse
// wie die Leibgarde erschweren die Tat nicht nachträglich
const OMEN_EVENTS = EVENT_IDS.filter((id) => !WAVE_EVENTS[id].ng);

/* Einträge: id, cat, rank, icon ('boss:<id>' = Bildnis des Herrn), optional
     val(S) + goal  – Zähler-Tat (Fortschrittsbalken, außer bar: false); watch = Zähler in Stats.data.c bzw. .best
     boss           – Kniff-Tat eines Herrn: verhüllt, bis er einmal bekämpft wurde
     veil           – verhüllt, bis diese NG+-Stufe erreicht ist (Stats.data.best.ng)
     hidden         – Geheimnis: „???“ mit Andeutung (deed.<id>.hint)
     title          – schaltet einen Beinamen frei (deed.title.<id>) */
const DEEDS = [
  // A · Der Weg hinab
  { id: 'firstBlood', cat: 'path', rank: 'bronze', icon: 'dBlood', val: (S) => S.c.kills, goal: 1, watch: 'kills', bar: false },
  { id: 'idol', cat: 'path', rank: 'bronze', icon: 'boss:ruins', val: (S) => S.boss.ruins.kills, goal: 1, bar: false, title: true },
  { id: 'lords5', cat: 'path', rank: 'silver', icon: 'wrathcrown', val: deedBossWins, goal: 5 },
  { id: 'allLords', cat: 'path', rank: 'gold', icon: 'dCrowns', val: deedBossWins, goal: BOSS_IDS.length, title: true },
  { id: 'baal', cat: 'path', rank: 'silver', icon: 'boss:hell', val: (S) => S.baal[0] + S.baal[1] + S.baal[2], goal: 1, bar: false, title: true },
  { id: 'hard', cat: 'path', rank: 'gold', icon: 'dSkull', veil: 1, val: (S) => S.baal[1], goal: 1, bar: false },
  { id: 'nightmare', cat: 'path', rank: 'gold', icon: 'dEye', veil: 2, val: (S) => S.baal[2], goal: 1, bar: false, title: true },
  { id: 'throne', cat: 'path', rank: 'gold', icon: 'crown', veil: 2, val: (S) => S.c.throne, goal: 1, watch: 'throne', bar: false, title: true },
  { id: 'shatter', cat: 'path', rank: 'gold', icon: 'crownBroken', veil: 2, val: (S) => S.c.shatter, goal: 1, watch: 'shatter', bar: false, title: true },

  // B · Kniffe der Herren
  { id: 'returnSender', cat: 'lords', rank: 'silver', icon: 'boss:ruins', boss: 'ruins' },
  { id: 'cleanWeb', cat: 'lords', rank: 'silver', icon: 'boss:forest', boss: 'forest' },
  { id: 'lastHead', cat: 'lords', rank: 'silver', icon: 'boss:swamp', boss: 'swamp' },
  { id: 'wallBreaker', cat: 'lords', rank: 'silver', icon: 'boss:cave', boss: 'cave' },
  { id: 'graspless', cat: 'lords', rank: 'silver', icon: 'boss:graveyard', boss: 'graveyard' },
  { id: 'divided', cat: 'lords', rank: 'silver', icon: 'boss:blight', boss: 'blight' },
  { id: 'lightningRod', cat: 'lords', rank: 'silver', icon: 'boss:shore', boss: 'shore' },
  { id: 'noneRise', cat: 'lords', rank: 'gold', icon: 'boss:field', boss: 'field' },
  { id: 'unfrozen', cat: 'lords', rank: 'silver', icon: 'boss:pass', boss: 'pass' },
  { id: 'stillHunter', cat: 'lords', rank: 'silver', icon: 'boss:desert', boss: 'desert' },
  { id: 'stoneShield', cat: 'lords', rank: 'silver', icon: 'boss:lair', boss: 'lair' },
  { id: 'neverFooled', cat: 'lords', rank: 'gold', icon: 'boss:spire', boss: 'spire' },
  { id: 'bladeOfGod', cat: 'lords', rank: 'gold', icon: 'boss:hell', boss: 'hell' },
  { id: 'untouched', cat: 'lords', rank: 'gold', icon: 'buckler' },
  { id: 'swiftDoom', cat: 'lords', rank: 'silver', icon: 'dHourglass' },
  // Blutadel (v0.9.11): Teilheilung vor den Herren ab Hart
  { id: 'threadbare', cat: 'lords', rank: 'silver', icon: 'potionEmpty', veil: 1 },

  // C · Kampfkunst
  { id: 'slayer1', cat: 'art', rank: 'bronze', icon: 'headsman', val: (S) => S.c.kills, goal: 100, watch: 'kills' },
  { id: 'slayer2', cat: 'art', rank: 'silver', icon: 'headsman', val: (S) => S.c.kills, goal: 1000, watch: 'kills' },
  { id: 'slayer3', cat: 'art', rank: 'gold', icon: 'headsman', val: (S) => S.c.kills, goal: 10000, watch: 'kills', title: true },
  { id: 'ironWall', cat: 'art', rank: 'silver', icon: 'stoneskin' },
  { id: 'combo4', cat: 'art', rank: 'silver', icon: 'bloodlust', val: (S) => S.best.combo, goal: 4, watch: 'combo', bar: false },
  { id: 'tempest', cat: 'art', rank: 'silver', icon: 'stormblade', val: (S) => S.best.whirlKills, goal: 5, watch: 'whirlKills', bar: false },
  { id: 'quake', cat: 'art', rank: 'silver', icon: 'quakestone' },
  { id: 'footwork', cat: 'art', rank: 'silver', icon: 'boots', val: (S) => S.c.kicksBack, goal: 50, watch: 'kicksBack' },
  { id: 'shieldBreaker', cat: 'art', rank: 'bronze', icon: 'wedge', val: (S) => S.c.guardsBroken, goal: 100, watch: 'guardsBroken' },
  { id: 'interrupter', cat: 'art', rank: 'silver', icon: 'dBreak', val: (S) => S.c.affixBreaks, goal: 50, watch: 'affixBreaks' },
  { id: 'wrathBreaker', cat: 'art', rank: 'bronze', icon: 'dWrath', veil: 1, val: (S) => S.c.wrathKills, goal: 50, watch: 'wrathKills' },
  { id: 'flawless5', cat: 'art', rank: 'gold', icon: 'ward' },

  // D · Omen & Horde
  { id: 'moonless', cat: 'omens', rank: 'silver', icon: 'dMoon' },
  { id: 'fogWalker', cat: 'omens', rank: 'silver', icon: 'dFog' },
  { id: 'omenReader', cat: 'omens', rank: 'silver', icon: 'ravenwing', val: (S) => OMEN_EVENTS.filter((k) => S.ev[k] > 0).length, goal: OMEN_EVENTS.length },
  { id: 'doubleOmen', cat: 'omens', rank: 'gold', icon: 'dOmen' },
  { id: 'bountyHunter', cat: 'omens', rank: 'silver', icon: 'trophy', val: (S) => S.c.bounties, goal: 5, watch: 'bounties' },
  { id: 'wagerWon', cat: 'omens', rank: 'silver', icon: 'dice', val: (S) => S.c.wagersWon, goal: 5, watch: 'wagersWon' },
  { id: 'wraithCatcher', cat: 'omens', rank: 'bronze', icon: 'crowcoin', val: (S) => S.c.wraiths, goal: 10, watch: 'wraiths' },
  { id: 'doubleAffix', cat: 'omens', rank: 'bronze', icon: 'duelring' },
  // Blutadel (v0.9.7): Champion-Hauptleute (js/captains.js)
  { id: 'captainHunter', cat: 'omens', rank: 'silver', icon: 'dCaptain', veil: 1, val: (S) => S.c.captains, goal: 10, watch: 'captains' },
  { id: 'captainUntouched', cat: 'omens', rank: 'gold', icon: 'dCaptain', veil: 1 },
  { id: 'noGuard', cat: 'omens', rank: 'silver', icon: 'dBanner', veil: 1 },

  // E · Gold, Händler & Askese
  { id: 'bigSpender', cat: 'gold', rank: 'silver', icon: 'haggler', val: (S) => S.c.goldSpent, goal: 10000, watch: 'goldSpent' },
  { id: 'fullyForged', cat: 'gold', rank: 'bronze', icon: 'armor' },
  { id: 'bloodPact', cat: 'gold', rank: 'silver', icon: 'bloodpact', veil: 2 },
  { id: 'phoenix', cat: 'gold', rank: 'bronze', icon: 'phoenix', val: (S) => S.c.phoenix, goal: 1, watch: 'phoenix', bar: false },
  { id: 'miser', cat: 'gold', rank: 'gold', icon: 'greed', title: true },
  { id: 'ascetic', cat: 'gold', rank: 'gold', icon: 'potionEmpty', title: true },

  // F · Barbaren & Meisterschaft
  { id: 'bloodBond', cat: 'heroes', rank: 'gold', icon: 'oath', val: (S) => HERO_IDS.filter((h) => S.hero[h].wins > 0).length, goal: HERO_IDS.length, title: true },
  { id: 'riposteMaster', cat: 'heroes', rank: 'silver', icon: 'sword', val: (S) => S.c.ripostes, goal: 100, watch: 'ripostes' },
  { id: 'unbending', cat: 'heroes', rank: 'silver', icon: 'axe', val: (S) => S.c.ironWill, goal: 100, watch: 'ironWill' },
  { id: 'curseweaver', cat: 'heroes', rank: 'silver', icon: 'staff', val: (S) => S.c.hexBursts, goal: 250, watch: 'hexBursts' },
  { id: 'impaler', cat: 'heroes', rank: 'silver', icon: 'claw', val: (S) => S.c.impales, goal: 50, watch: 'impales' },
  { id: 'halfWay', cat: 'heroes', rank: 'silver', icon: 'warpaint', val: deedTopRank, goal: 50, fmt: 'rank' },
  { id: 'firstMarked', cat: 'heroes', rank: 'gold', icon: 'dMark', val: deedTopRank, goal: MASTERY.maxRank, fmt: 'rank' },
  // Blutadel (v0.9.12): Siegesmal – Baal-Stürze je Barbar und Stufe (Stats.data.hero[h].baal)
  { id: 'threeSeals', cat: 'heroes', rank: 'gold', icon: 'dSeals', val: (S) => Math.max(...HERO_IDS.map((h) => S.hero[h].baal.filter((n) => n > 0).length)), goal: NG_MAX + 1, title: true },
  { id: 'nightmareBond', cat: 'heroes', rank: 'gold', icon: 'dEye', veil: 2, val: (S) => HERO_IDS.filter((h) => S.hero[h].baal[NG_MAX] > 0).length, goal: HERO_IDS.length },

  // G · Asche & Traum (Hart und Albtraum)
  { id: 'ashDouser', cat: 'ash', rank: 'silver', icon: 'ashurn', veil: 1, val: (S) => S.c.ashDoused, goal: 100, watch: 'ashDoused' },
  { id: 'noAshen', cat: 'ash', rank: 'silver', icon: 'embers', veil: 1 },
  { id: 'deceived', cat: 'ash', rank: 'bronze', icon: 'dPortal', veil: 2 },
  { id: 'shadowUntouched', cat: 'ash', rank: 'gold', icon: 'shadowoil', veil: 2 },
  { id: 'pulse10', cat: 'ash', rank: 'gold', icon: 'heart', veil: 2 },
  { id: 'taintedBaal', cat: 'ash', rank: 'gold', icon: 'forbidden', veil: 2 },
  // Schattentribunal (Blutadel, seit v0.9.8)
  { id: 'tribunal', cat: 'ash', rank: 'silver', icon: 'dTribunal', veil: 1, val: (S) => S.c.tribunals, goal: 1, watch: 'tribunals', bar: false },
  { id: 'allMirrors', cat: 'ash', rank: 'gold', icon: 'oath', veil: 1, val: (S) => HERO_IDS.filter((h) => S.hero[h].tribunals > 0).length, goal: HERO_IDS.length, watch: 'tribunals', title: true },
  { id: 'tribunalUntouched', cat: 'ash', rank: 'gold', icon: 'shadowoil', veil: 1 },

  // H · Zerbrochene Reiche & Arena
  { id: 'cartographer', cat: 'realms', rank: 'gold', icon: 'crowmap', val: (S) => MID_REALMS.filter((id) => S.realm[id] > 0).length, goal: MID_REALMS.length, title: true },
  { id: 'wanderer', cat: 'realms', rank: 'gold', icon: 'spurs' },
  { id: 'columnCrush', cat: 'realms', rank: 'silver', icon: 'dColumn' },
  { id: 'kegBlast', cat: 'realms', rank: 'silver', icon: 'dKeg' },
  { id: 'arenaKiller', cat: 'realms', rank: 'bronze', icon: 'groundrune', val: (S) => S.c.propKills, goal: 100, watch: 'propKills' },
  // Heimsuchungen (Blutadel, seit v0.9.9): jede einmal bis zum Herrn überstanden bzw. ein Reich mit Gefahr 3
  { id: 'haunted', cat: 'realms', rank: 'gold', icon: 'dPortal', veil: 1, val: (S) => HAUNT_IDS.filter((id) => S.haunt[id] > 0).length, goal: HAUNT_IDS.length, title: true },
  { id: 'direHaunt', cat: 'realms', rank: 'silver', icon: 'dSkull', veil: 1 },

  // J · Der Abgrund (Endloser Abstieg)
  { id: 'descend2', cat: 'abyss', rank: 'bronze', icon: 'dStair', val: (S) => S.best.endlessCircle, goal: 2, watch: 'endlessCircle', bar: false },
  { id: 'descend3', cat: 'abyss', rank: 'silver', icon: 'dStair', val: (S) => S.best.endlessCircle, goal: 3, watch: 'endlessCircle', bar: false },
  { id: 'abyssWalker', cat: 'abyss', rank: 'gold', icon: 'dAbyss', val: (S) => S.best.endlessCircle, goal: 5, watch: 'endlessCircle', bar: false, title: true },
  { id: 'hundredfold', cat: 'abyss', rank: 'gold', icon: 'dHundred' },
  { id: 'thriceFallen', cat: 'abyss', rank: 'silver', icon: 'boss:hell' },
  { id: 'abyssMarked', cat: 'abyss', rank: 'silver', icon: 'forbidden' },
  { id: 'unbrokenDescent', cat: 'abyss', rank: 'gold', icon: 'dChain' },
  { id: 'noTithe', cat: 'abyss', rank: 'silver', icon: 'heart' },
  { id: 'deepCartographer', cat: 'abyss', rank: 'silver', icon: 'crowmap' },

  // I · Geheimnisse
  { id: 'impDeath', cat: 'secrets', rank: 'bronze', icon: 'salamander', hidden: true },
  { id: 'kegFool', cat: 'secrets', rank: 'bronze', icon: 'dKeg', hidden: true },
  { id: 'threeDice', cat: 'secrets', rank: 'bronze', icon: 'dice', hidden: true },
  { id: 'shadowSalute', cat: 'secrets', rank: 'silver', icon: 'fencer', hidden: true, veil: 2 },
  { id: 'deathsDoor', cat: 'secrets', rank: 'gold', icon: 'dSkull', hidden: true },
];
const DEED = Object.fromEntries(DEEDS.map((d) => [d.id, d]));
// Platzhalter der Bedingungstexte (deed.<id>.desc): {goal} und die Schwellen aus DEED_GOALS
function deedVars(d) {
  const o = {};
  const circle = ['unbroken', 'noTithe'];   // Kreise in römischen Ziffern
  for (const [k, v] of Object.entries(DEED_GOALS)) o[k] = k === 'deathsDoor' || k === 'threadbare' ? fmtInt(v * 100) : circle.includes(k) ? roman(v) : fmtInt(v);
  o.realms = fmtInt(MID_REALMS.length);
  if (d && d.goal) o.goal = d.watch === 'endlessCircle' ? roman(d.goal) : fmtInt(d.goal);
  return o;
}
// Schwellen der Ereignis-Taten (⚖ beim Spielen prüfen)
const DEED_GOALS = { skulls: 10, walls: 3, stalls: 3, swift: 60, perfect: 5, quake: 6, flawless: 5, pulse: 10, tainted: 3,
  wander: 9, ashWave: 6, props: 3, dice: 3, deathsDoor: 0.05, threadbare: 0.3, forged: 5, affixes: 2, combo: 4,
  hundred: 100, thrice: 3, unbroken: 4, noTithe: 5 };

const Deeds = (() => {
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const blank = () => ({ v: 2, done: {}, retro: [], title: null, deep: 0, gold: false });
  const circleOk = (v) => (Number.isFinite(v) && v >= 1 ? Math.min(999, Math.floor(v)) : 0);

  // gespeicherten Stand bereinigen: unbekannte Taten und kaputte Daten fallen weg
  function clean(s) {
    if (!s || typeof s !== 'object') return null;
    const out = blank();
    if (s.done && typeof s.done === 'object') {
      for (const [id, d] of Object.entries(s.done)) if (own(DEED, id) && typeof d === 'string' && !isNaN(Date.parse(d))) out.done[id] = new Date(d).toISOString();
    }
    if (Array.isArray(s.retro)) out.retro = [...new Set(s.retro.filter((id) => own(out.done, id)))];
    if (typeof s.title === 'string' && own(out.done, s.title) && DEED[s.title].title) out.title = s.title;
    out.deep = circleOk(s.deep);
    // bereits freigeschaltete Palette bleibt: Stände vor v: 2 galten mit DEED_GOLD_OLD Taten als Blutgold
    out.gold = s.gold === true || (!(s.v >= 2) && Object.keys(out.done).length >= DEED_GOLD_OLD);
    return out;
  }

  const stored = Store.get(DEEDS_KEY, null);
  let data = clean(stored) || blank();
  if (stored && !(stored.v >= 2)) Store.set(DEEDS_KEY, data);   // alten Stand gleich mit dem Blutgold-Vermerk sichern
  let first = !stored;          // erster Start mit Ruhmestaten: Altstand nachträglich prüfen (Deeds.init)
  let note = 0;                 // so viele wurden nachträglich errungen (einmaliger Hinweis im Hauptmenü)
  let cause = null;             // laufende Explosion für die Todesursache (Feuertod, eigenes Pulverfass)
  const save = () => Store.set(DEEDS_KEY, data);

  // Ereignisse zählen nur in echten Läufen (g gibt es erst ab js/game.js)
  const live = () => typeof g !== 'undefined' && !g.practice && !!g.deedRun;
  const has = (id) => own(data.done, id);
  const count = () => Object.keys(data.done).length;
  const goldOpen = () => data.gold || count() >= DEED_GOLD_PAL;
  // Kopfzeile der Taten: die verhüllte Gruppe „Der Abgrund“ zählt erst mit, wenn sie sichtbar ist
  const countRank = (r) => DEEDS.filter((d) => d.rank === r && has(d.id) && deedShown(d)).length;
  const totalRank = (r) => DEEDS.filter((d) => d.rank === r && deedShown(d)).length;
  const total = () => DEEDS.filter(deedShown).length;
  const shownCount = () => DEEDS.filter((d) => has(d.id) && deedShown(d)).length;

  /* Tat errungen. o.retro = nachträglich (ohne Plakette, als „vor den Ruhmestaten“ markiert).
     Im Lauf kommt sie in die Warteschlange der Plakette und in die Liste fürs Laufende. */
  function unlock(id, o = {}) {
    if (!own(DEED, id) || has(id)) return false;
    data.done[id] = new Date().toISOString();
    if (o.retro) data.retro.push(id);
    save();                     // selten genug: gleich sichern
    if (!o.retro && typeof g !== 'undefined' && g.deedRun && g.deedRun.live) {
      g.deedPops.push(id);
      g.deedNew.push(id);
    }
    return true;
  }
  // Ereignis-Tat: nur in echten Läufen
  const earn = (id) => live() && unlock(id);

  // Zähler-Taten gegen die Statistik prüfen; key = nur Taten, die diesen Zähler beobachten (sonst alle)
  function check(key, o = {}) {
    let n = 0;
    const S = Stats.data;
    for (const d of DEEDS) {
      if (!d.val || has(d.id) || (key && d.watch !== key)) continue;
      if (d.val(S) >= d.goal && unlock(d.id, o)) n++;
    }
    return n;
  }

  // nach dem Laden von js/game.js: Altstand einmalig nachträglich freischalten
  function init() {
    const deeper = deepFromStats();
    if (first) {
      first = false;
      note = check(null, { retro: true });
      save();
    } else {
      check(null, { retro: true });
      if (deeper) save();
    }
  }

  // Fortschritt einer Zähler-Tat: { have, goal } oder null
  function progress(id) {
    const d = DEED[id];
    if (!d || !d.val) return null;
    return { have: Math.max(0, Math.min(d.val(Stats.data), d.goal)), goal: d.goal };
  }

  /* Sichtbarkeit in der Liste: 'open' | 'veiled' (Stufe nicht erreicht) | 'boss' (Herr nie bekämpft) | 'hidden' (Geheimnis) */
  function shown(id) {
    const d = DEED[id], S = Stats.data;
    if (has(id)) return 'open';
    if (d.veil && S.best.ng < d.veil) return 'veiled';
    if (d.boss) {
      const b = S.boss[d.boss];
      if (!(b.fights > 0 || b.kills > 0 || b.deaths > 0)) return 'boss';
    }
    return d.hidden ? 'hidden' : 'open';
  }

  /* ---------- Beiname ---------- */
  const title = () => (data.title && has(data.title) ? data.title : null);
  function setTitle(id) {
    if (id !== null && (!has(id) || !DEED[id].title)) return false;
    data.title = id;
    save();
    return true;
  }

  /* ---------- Laufzustand ---------- */
  const freshBoss = (id, startHp = 1) => ({ id, startHp, hurt: false, skulls: 0, grabbed: false, poisoned: false, frozen: false, risen: false, burst: false,
    stalls: 0, decoy: false, sword: 0, swordHurt: false, snap: null });
  // neuer Lauf (auch beim Fortsetzen am Runenstein): Warteschlange und Liste fürs Laufende leeren
  function runStart() {
    g.deedRun = { live: true, bought: false, potion: false, tainted: 0, revived: false, flawless: 0, perfect: 0, pulse: 0, lie: null, boss: null, ash: false,
      baal: 0, broke: false, tithed: false };
    g.deedPops = []; g.deedPop = null; g.deedNew = [];
  }
  // Hauptmenü: der Lauf ist vorbei, keine Plaketten mehr
  function runLeave() {
    if (g.deedRun) g.deedRun.live = false;
    g.deedPops = []; g.deedPop = null;
  }
  // für den Runenstein (js/checkpoint.js)
  function saveRun() {
    const R = g.deedRun;
    if (!R) return null;
    return { bought: R.bought, potion: R.potion, tainted: R.tainted, revived: R.revived, flawless: R.flawless, perfect: R.perfect, pulse: R.pulse, lie: R.lie,
      baal: R.baal, broke: R.broke, tithed: R.tithed };
  }
  function cleanRun(s) {
    if (!s || typeof s !== 'object') return null;
    const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
    return { bought: s.bought === true, potion: s.potion === true, tainted: n(s.tainted), revived: s.revived === true,
      flawless: n(s.flawless), perfect: n(s.perfect), pulse: n(s.pulse), lie: MID_REALMS.includes(s.lie) ? s.lie : null,
      baal: n(s.baal), broke: s.broke === true, tithed: s.tithed === true };
  }
  /* Fortsetzen am Runenstein: nach „Speichern & Beenden“ geht nichts verloren; nach dem Tod verwirkt der Lauf
     Geizkragen und Asket, und die Ketten (Makellos, Eiserne Wand, Pulshiebe) beginnen neu.
     Ältere Runensteine ohne Laufzustand: wie verwirkt (nicht nachprüfbar). */
  function resume(saved, kind) {
    runStart();
    const s = cleanRun(saved), R = g.deedRun;
    if (s) Object.assign(R, s); else R.revived = true;
    if (kind === 'death') { R.revived = true; R.flawless = 0; R.perfect = 0; R.pulse = 0; }
  }

  /* ---------- Ereignisse aus dem Spiel ---------- */
  function on(ev, a, b) {
    if (!live()) return;
    const R = g.deedRun, B = R.boss;
    switch (ev) {
      // voller Treffer am Barbaren (wie g.waveDamaged: Blutschild und Knochenamulett zählen nicht); a = Angreifer
      case 'hurt':
        R.perfect = 0;
        if (B) { B.hurt = true; if (B.sword === 1) B.swordHurt = true; }
        if (a && ((typeof Shadow !== 'undefined' && a instanceof Shadow) || a.captain)) a.deedHit = true;   // Schatten, Hauptmann
        if (a && a.tribunal && g.tribunal) g.tribunal.hurt = true;                                          // Schattentribunal
        break;
      case 'perfect':
        if (++R.perfect >= DEED_GOALS.perfect) earn('ironWall');
        break;
      // Hieb oder Tritt im Albtraum: a = im Takt (Pulshieb)
      case 'strike':
        if (!runTier().dream) break;
        R.pulse = a ? R.pulse + 1 : 0;
        if (R.pulse >= DEED_GOALS.pulse) earn('pulse10');
        break;
      case 'kill':
        if (a.affixes && a.affixes.length >= DEED_GOALS.affixes) earn('doubleAffix');
        break;
      case 'smash':           // a = so viele Gegner traf der Erdspalter
        if (a >= DEED_GOALS.quake) earn('quake');
        break;
      case 'potion': R.potion = true; break;
      case 'buy':             // a = Ware, b = Stufe danach
        R.bought = true;
        if (a === 'bloodpact') earn('bloodPact');
        if (b >= DEED_GOALS.forged && SHOP_TABS.find((tb) => tb.id === 'gear').items.includes(a)) earn('fullyForged');
        break;
      case 'reroll':          // a = Würfe in dieser Segenswahl
        if (a >= DEED_GOALS.dice) earn('threeDice');
        break;
      case 'tainted': R.tainted++; break;
      case 'kickBack':        // Geschoss zum Absender zurückgetreten
        if (B && g.boss && g.boss.id === 'ruins' && B.id === 'ruins' && ++B.skulls >= DEED_GOALS.skulls) earn('returnSender');
        break;
      case 'waveStart': R.ash = false; break;
      case 'ashRise': R.ash = true; break;
      // Welle überstanden (vor dem Räumen von g.event): a = makellos
      case 'waveCleared': {
        R.flawless = a ? R.flawless + 1 : 0;
        if (R.flawless >= DEED_GOALS.flawless) earn('flawless5');
        const ids = eventIds(g);
        if (a && ids.includes('bloodmoon')) earn('moonless');
        if (a && ids.includes('fog')) earn('fogWalker');
        if (a && g.event2) earn('doubleOmen');
        if (runTier().ashen > 0 && g.wave >= DEED_GOALS.ashWave && !R.ash) earn('noAshen');
        if (!isEndless()) {
          if (Object.keys(g.visited).length >= DEED_GOALS.wander) earn('wanderer');
          break;
        }
        // Endloser Abstieg
        if (absWave() >= DEED_GOALS.hundred) earn('hundredfold');
        if (CURSE_IDS.every((id) => (g.player.mods.curses || {})[id] > 0)) earn('abyssMarked');
        if (MID_REALMS.every((id) => g.visited[id])) earn('deepCartographer');
        break;
      }
      // Endloser Abstieg: Baal gestürzt (vor dem Abstieg), Kreis erreicht (a), Fluch gelöst, Zehnt gezahlt
      case 'circleCleared':
        if (++R.baal >= DEED_GOALS.thrice) earn('thriceFallen');
        break;
      case 'circle':
        deepen(a);
        if (a >= DEED_GOALS.unbroken && !R.broke && !R.revived) earn('unbrokenDescent');
        if (a >= DEED_GOALS.noTithe && !R.tithed) earn('noTithe');
        break;
      case 'curseBroken': if (isEndless()) R.broke = true; break;
      case 'tithe': R.tithed = true; break;
      case 'bossStart': R.boss = freshBoss(a, b); break;   // b = Lebensanteil zu Kampfbeginn
      // Einzelheiten im Bosskampf (js/bosses.js): a = Art
      case 'boss':
        if (!B || !g.boss || g.boss.id !== B.id) break;
        if (a === 'grabbed') B.grabbed = true;
        else if (a === 'risen') B.risen = true;
        else if (a === 'burst') B.burst = true;
        else if (a === 'decoy') B.decoy = true;
        else if (a === 'rod' && B.id === 'shore') earn('lightningRod');
        else if (a === 'stall' && B.id === 'lair' && ++B.stalls >= DEED_GOALS.stalls) earn('stoneShield');
        break;
      // Todesstoß (bossDie): Momentaufnahme – ausgewertet wird erst, wenn der Todeskampf überstanden ist
      case 'bossDie':
        if (B && B.id === a.id) {
          const p = g.player;
          B.snap = { hp: p.hp / p.maxHp, heads: a.id === 'swamp' && !(a.heads || []).some((h) => h.alive) };
        }
        break;
      case 'bossSlain': bossSlain(a, b); break;
      case 'lie': R.lie = a; break;         // durch ein Trugportal in dieses Reich
      case 'ngPlus': R.bought = false; R.potion = false; R.tainted = 0; break;
      case 'shadow': if (!a.deedHit) earn('shadowUntouched'); break;
      case 'captain':         // a = { untouched, guarded } (captainSlain in js/captains.js)
        if (a.untouched) earn('captainUntouched');
        if (a.guarded) earn('noGuard');
        break;
      case 'salute': earn('shadowSalute'); break;
      case 'tribunal': if (a.untouched) earn('tribunalUntouched'); break;   // a = { untouched } (tribunalCleared in js/shadow.js)
      case 'haunt': if (a.danger >= 3) earn('direHaunt'); break;            // a = { danger } (hauntCleared in js/hauntings.js)
      case 'props':           // a = Objekt ('column' | 'keg'), b = so viele Gegner fielen
        if (b >= DEED_GOALS.props) earn(a === 'column' ? 'columnCrush' : 'kegBlast');
        break;
      case 'rank':            // Meistergrad im Lauf erreicht
        if (a >= 50) earn('halfWay');
        if (a >= MASTERY.maxRank) earn('firstMarked');
        break;
      case 'death':
        if (cause === 'blast') earn('impDeath');
        if (cause === 'kegSelf') earn('kegFool');
        break;
    }
  }

  // Herr gefallen und der Barbar hat den Todeskampf überlebt (bossCleared): b = Boss, time = Kampfzeit (s)
  function bossSlain(b, time) {
    const R = g.deedRun, B = R.boss;
    if (!B || B.id !== b.id) return;
    const snap = B.snap || { hp: 1, heads: false };
    if (!B.hurt) earn('untouched');
    if (time > 0 && time < DEED_GOALS.swift) earn('swiftDoom');
    if (snap.hp < DEED_GOALS.deathsDoor) earn('deathsDoor');
    // Am seidenen Faden: nur wo vor dem Herrn bloß teilweise geheilt wird (ab Hart)
    if (runTier().bossHeal < 1 && B.startHp < DEED_GOALS.threadbare) earn('threadbare');
    if (R.lie === b.id) earn('deceived');
    switch (b.id) {
      case 'forest': if (!B.poisoned) earn('cleanWeb'); break;
      case 'swamp': if (snap.heads) earn('lastHead'); break;
      case 'graveyard': if (!B.grabbed) earn('graspless'); break;
      case 'blight': if (b.split && !b.joined) earn('divided'); break;
      case 'field': if (!B.risen) earn('noneRise'); break;
      case 'pass': if (!B.frozen) earn('unfrozen'); break;
      case 'desert': if (!B.burst) earn('stillHunter'); break;
      case 'spire': if (!B.decoy) earn('neverFooled'); break;
      case 'hell':
        if (isEndless()) break;   // Geizkragen, Asket und verdorbener Baal gelten nur in der Blutarena
        if (!R.revived && !R.bought) earn('miser');
        if (!R.revived && !R.potion) earn('ascetic');
        if (g.ng >= NG_MAX && R.tainted >= DEED_GOALS.tainted) earn('taintedBaal');
        break;
    }
    R.boss = null;
  }

  /* je Schritt im Kampf (PLAYING): Zustände am Barbaren, die nicht als Ereignis kommen, und die Plakette */
  function tick(dt) {
    popTick(dt);
    if (!live()) return;
    const R = g.deedRun, B = R.boss, b = g.boss, p = g.player;
    if (g.bestMult >= DEED_GOALS.combo) earn('combo4');
    if (!B || !b || b.id !== B.id || b.dead || p.dead) return;
    if ((p.dot && p.dot.kind === 'poison') || p.slowT > 0) B.poisoned = true;   // Spinnenkönigin: Gift oder Netz
    if (p.frost && p.frost.frozenT > 0) B.frozen = true;                          // Hrimgar: eingefroren
    if (b.id === 'cave' && b.crashes >= DEED_GOALS.walls) earn('wallBreaker');
    // Baals Schwertphase: beginnt mit der Gestalt des Kriegers, endet mit dem Koloss
    if (b.id === 'hell') {
      if (b.form === 'warrior' && B.sword === 0) { B.sword = 1; B.swordHurt = false; }
      else if (b.form !== 'warrior' && B.sword === 1) { B.sword = 2; if (!B.swordHurt) earn('bladeOfGod'); }
    }
  }

  // Plakette: nacheinander, nie über einer Grad-Meldung (g.mxUp) – die wartet nicht, die Tat schon
  // (auch eine schon stehende Plakette wartet: ihre Zeit läuft erst nach der Grad-Meldung weiter)
  function popTick(dt) {
    if (!g.deedPops) return;
    if (g.deedPop) {
      if (!g.mxUp) g.deedPop.t -= dt;
      if (g.deedPop.t <= 0) g.deedPop = null;
      return;
    }
    if (g.mxUp || !g.deedPops.length) return;
    const id = g.deedPops.shift();
    g.deedPop = { id, t: DEED_POP_DUR };
    Sfx.deed(DEED[id].rank);
  }

  // Explosion mit bekannter Ursache: kind ('blast' | 'kegSelf' | null) gilt, solange fn läuft
  function during(kind, fn) {
    const was = cause;
    cause = kind;
    try { fn(); } finally { cause = was; }
  }

  /* ---------- Lohn der Tiefe: tiefster je erreichter Kreis (nur echte Läufe) ---------- */
  function deepen(c) {
    if (!live() || !(c > data.deep)) return;
    data.deep = circleOk(c);
    save();
  }
  const deep = () => data.deep;
  // wie die Zähler-Taten folgt auch der Lohn der Tiefe der Statistik (tiefster Kreis echter Läufe), z. B. nach dem Zurücksetzen
  function deepFromStats() {
    const c = Stats.data && Stats.data.best ? Stats.data.best.endlessCircle : 0;
    if (!(c > data.deep)) return false;
    data.deep = circleOk(c);
    return true;
  }

  /* ---------- Zurücksetzen, Export, Import ---------- */
  // Ruhmestaten löschen: die Zähler-Taten kommen aus der Statistik gleich wieder (still, als „vor den Ruhmestaten“)
  function reset() {
    data = blank();
    deepFromStats();
    save();
    check(null, { retro: true });
  }
  const exportData = () => JSON.parse(JSON.stringify(data));
  // Export einlesen: je Tat gilt das frühere Datum; danach Zähler-Taten aus der (ebenfalls eingelesenen) Statistik
  function merge(raw) {
    const s = clean(raw);
    if (!s) return check(null) > 0;
    let changed = false;
    for (const [id, d] of Object.entries(s.done)) {
      if (!has(id) || Date.parse(d) < Date.parse(data.done[id])) {
        data.done[id] = d;
        if (s.retro.includes(id) && !data.retro.includes(id)) data.retro.push(id);
        changed = true;
      }
    }
    if (!data.title && s.title) data.title = s.title;
    if (s.deep > data.deep) { data.deep = s.deep; changed = true; }
    if (s.gold && !data.gold) { data.gold = true; changed = true; }
    save();
    return check(null) > 0 || changed;
  }

  return {
    get data() { return data; },
    has, count, goldOpen, countRank, totalRank, total, shownCount, deep, unlock, check, init, progress, shown, title, setTitle,
    runStart, runLeave, saveRun, resume, on, tick, during, reset, exportData, merge,
    isRetro: (id) => data.retro.includes(id),
    date: (id) => (has(id) ? data.done[id] : null),
    any: () => count() > 0,
    // alle Gold-Taten der Blutarena errungen: Trophäe im Titelbild (der Abgrund hat sein eigenes Siegel)
    allGold: () => DEEDS.every((d) => d.rank !== 'gold' || d.cat === 'abyss' || has(d.id)),
    // einmaliger Hinweis im Hauptmenü nach dem nachträglichen Freischalten
    takeNote() { const n = note; note = 0; return n; },
  };
})();

/* ---------- Bildschirm im Hauptmenü bzw. aus der Pause (Zustand DEEDS, Zeichnen: drawDeeds in js/render.js) ----------
   g.deedsView = { tab, sel, top, from }: Reiter (deedCats), markierte Zeile, erste sichtbare Zeile, Herkunft */
const DEEDS_ROWS = 8;
const deedsOf = (tab) => DEEDS.filter((d) => d.cat === deedCats()[tab]);

function openDeeds(from) {
  Sfx.select();
  Stats.flush();
  const v = g.deedsView;
  g.deedsView = { tab: v ? Math.min(v.tab, deedCats().length - 1) : 0, sel: 0, top: 0, from: from || 'TITLE' };   // der Reiter bleibt vom letzten Öffnen
  setState('DEEDS');
}

function deedsTabTo(i) {
  const v = g.deedsView, n = deedCats().length;
  i = ((i % n) + n) % n;
  if (i === v.tab) return;
  v.tab = i; v.sel = 0; v.top = 0;
  Sfx.select();
}

function deedsScroll() {
  const v = g.deedsView, n = deedsOf(v.tab).length;
  v.top = clamp(v.top, v.sel - DEEDS_ROWS + 1, v.sel);
  v.top = clamp(v.top, 0, Math.max(0, n - DEEDS_ROWS));
}

// Beiname an- bzw. ablegen (Enter auf eine errungene Tat mit Beinamen)
function deedsToggleTitle(id) {
  const d = DEED[id];
  if (!d.title || !Deeds.has(id)) { Sfx.denied(); g.toast = { text: tr(d.title ? 'deeds.titleLocked' : 'deeds.noTitle'), t: 1.6 }; return; }
  const on = Deeds.title() !== id;
  Deeds.setTitle(on ? id : null);
  Sfx.select();
  g.toast = { text: on ? tr('deeds.titleOn', { name: tr('deed.title.' + id) }) : tr('deeds.titleOff'), t: 1.8 };
}

function closeDeeds() {
  Sfx.select();
  setState(g.deedsView.from === 'PAUSED' ? 'PAUSED' : 'TITLE');
}

function updateDeeds() {
  const v = g.deedsView, link = Hits.click('deedsLinks');
  if ((link && link.id === 'back') || Input.wasPressed(KEYS.back) || Input.wasPressed(['Mouse2'])) { closeDeeds(); return; }
  const tabClick = Hits.click('deedsTab');
  if (tabClick) { deedsTabTo(tabClick.i); return; }
  if (navPressed('Left')) { deedsTabTo(v.tab - 1); return; }
  if (navPressed('Right')) { deedsTabTo(v.tab + 1); return; }
  if (Input.wasPressed(KEYS.bindTab)) { deedsTabTo(v.tab + (Input.wasPressed(['PadLB']) ? -1 : 1)); return; }
  // Mausrad: über der Liste blättern, sonst den Reiter wechseln
  const overList = Hits.at('deedsList');
  if (!overList && Input.wasPressed(['WheelUp'])) { deedsTabTo(v.tab - 1); return; }
  if (!overList && Input.wasPressed(['WheelDown'])) { deedsTabTo(v.tab + 1); return; }
  const list = deedsOf(v.tab), n = list.length, was = v.sel;
  const hov = Hits.hover('deedsRow'), click = Hits.click('deedsRow');
  if (hov) v.sel = v.top + hov.i;
  // Klick wählt; auf eine errungene Tat mit Beinamen legt er ihn zugleich an bzw. ab
  if (click) {
    const d = list[v.top + click.i];
    v.sel = v.top + click.i;
    if (d.title && Deeds.has(d.id)) { deedsToggleTitle(d.id); deedsScroll(); return; }
  }
  if (navPressed('Up') || (overList && Input.wasPressed(['WheelUp']))) v.sel--;
  else if (navPressed('Down') || (overList && Input.wasPressed(['WheelDown']))) v.sel++;
  else if (Input.wasPressed(KEYS.pageUp)) v.sel -= DEEDS_ROWS;
  else if (Input.wasPressed(KEYS.pageDown)) v.sel += DEEDS_ROWS;
  else if (Input.wasPressed(KEYS.listHome)) v.sel = 0;
  else if (Input.wasPressed(KEYS.listEnd)) v.sel = n - 1;
  else if (Input.wasPressed(KEYS.start)) { deedsToggleTitle(list[clamp(v.sel, 0, n - 1)].id); return; }
  v.sel = clamp(v.sel, 0, n - 1);
  if (v.sel !== was) Sfx.select();
  deedsScroll();
}
