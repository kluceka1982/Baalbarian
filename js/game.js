'use strict';

/* =========================================================
   Spielzustand, Zustandsmaschine & Spielschleife
   INTRO (Studio-Logo, nur beim Start) → TITLE (Hauptmenü) → SELECT (Barbar wählen) → [TIER: Startstufe, nur mit
   freigeschalteter NG+-Stufe] → [STORY: Storybild, nur beim Start aus dem Hauptmenü bei Normal] → CONTROLS
   → PLAYING ⇄ PAUSED → GAME_OVER (Menü)
   PLAYING → BOON (Segenswahl nach jeder Welle) → PLAYING
   nach der 5. Welle eines Abschnitts: BOON → Bosskampf (g.stage 'boss', js/bosses.js)
   → seltener Segen → PLAYING mit Händler ⇄ SHOP → Tor → nächster Abschnitt
   nach Baal: [ENDING: Wahl nach NG+2] → STORY (Epilog als Storybild) → CREDITS (Abspann, js/credits.js) → VICTORY
   (Namenseingabe) → SCORES → VICTORY-Menü: New Game+ (max. NG+2) oder Hauptmenü
   Untermenüs: OPTIONS (aus Titel/Pause) → BINDINGS, SCORES, CONTROLS (nur ansehen) – Menüs in js/menu.js
   OPTIONS (nur aus dem Titel) → RESET (Fortschritt zurücksetzen, mit Rückfrage)
   STATS (Statistik, aus dem Hauptmenü nach dem ersten beendeten Lauf, js/stats.js)
   DEV (Dev-Menü, nur mit ?dev=1, aus PLAYING / PAUSED, js/dev.js)
   ========================================================= */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const g = {
  state: 'INTRO', stateT: 0, time: 0,
  introPinged: false,   // Ping des Intros schon gespielt
  wake: { lit: false, litT: 0, waitT: -1 },   // Startbildschirm: Glut entfacht? / seit wann / seit der ersten Eingabe
  player: new Player(),
  enemies: [], arrows: [], particles: [], texts: [], portals: [], rings: [], banners: [], hazards: [],
  cam: { x: (ARENA_W - VIEW_W) / 2 },
  shake: 0, hitstop: 0, hurtFlash: 0,
  wave: 0, queue: [], spawnT: 0, waveIntroT: 0, waveDamaged: false,
  score: 0, comboHits: 0, bestMult: 1, kills: 0, perfectBlocks: 0,
  highscore: Store.get('baalbarian.highscore', 0),
  bestWave: Store.get('baalbarian.bestwave', 0),
  newRecord: false, deathT: 0, hintT: 0, showHelp: false,
  emitT: [], emitN: [], auraT: 0, toast: null,
  biome: 'ruins',        // aktiver Abschnitt (Kulisse), siehe js/biomes.js
  nextBiome: 'ruins',    // Abschnitt der zuletzt gestarteten Welle (Banner evtl. noch ausstehend)
  diff: waveDifficulty(1),
  event: null,          // Wellen-Ereignis der laufenden Welle (Schlüssel in WAVE_EVENTS, js/waves.js)
  event2: null,         // zweites Ereignis beim Doppelten Omen (Albtraum ab Welle 21), sonst null
  eventBag: [],         // noch nicht gezogene Ereignisse dieses Laufs
  eventWave: 0,         // Welle des letzten Ereignisses
  eventCount: {},       // Ereignisse je Reich in diesem Durchlauf (Obergrenze NG_PLUS[n].waves.eventMax)
  theme: 'ordinary',    // Wellenthema (THEMES in js/waves.js)
  form: { id: 'trickle', n: 0, burst: 0, side: 1, half: 0 },   // Formation der Welle (FORMATIONS) und ihr Zählstand
  incident: null,       // Zwischenfall der Welle: { id, at, total, done } (INCIDENTS in js/incidents.js)
  incidentLast: null,   // zuletzt ausgelöster Zwischenfall (kommt selten zweimal hintereinander)
  altar: null,          // Blutaltar (Zwischenfall): { x, t, hold, used, sinkT }
  wager: null,          // offene Omen-Wahl (Baals Wette): { n, intro, t, sel }
  wagerChosen: false,   // startWave nach der Wahl: keine zweite Wahl
  quakeT: 0,            // Erdbeben (Ereignis): Sekunden bis zum nächsten Beben
  props: [],            // Arena-Objekte der Welle (js/arena.js)
  propLabelT: 0,        // so lange stehen ihre Namen über ihnen
  bountyCaught: false,  // Kopfgeld-Ziel dieser Welle erlegt
  bonusBoon: false,     // nach der Segenswahl folgt noch eine ('shadow' = Schattenbarbar erschlagen, 'tribunal' = Schattentribunal)
  vowT: 0,              // Atempause nach einer freien Welle, danach selten die Bluteid-Tafel, sonst die nächste Welle (js/vows.js)
  vowPick: null,        // offene Bluteid-Tafel { list, sel, portent }
  vow: null,            // abgelegter Eid für die laufende bzw. nächste Welle (VOWS-id)
  vowAfter: false,      // nach der Zusatzwahl (Schatten, Tribunal) einer freien Welle geht es wie nach jeder freien Welle weiter (afterFreeWave)
  vowRealm: 0,          // Reich der letzten Bluteid-Tafel (höchstens eine je Reich)
  practice: false,      // Testlauf ab späterer Welle (?wave=N) – zählt nicht für Rekorde
  boonT: 0,             // Wartezeit bis zur Segenswahl nach einer Welle (js/boons.js)
  boonChoices: null, boonSel: 0, boonRare: false,
  boonFrom: 'WAVE',     // 'WAVE' = nach einer Welle, 'SHOP' = Blutreliquie vom Händler, 'RITE' = Erste Weihe vor Welle 1
  // Meisterschaft (js/mastery.js): eingefrorener Grad, Startvorteile, EP dieses Laufs (gesamt, je Quelle, neue Reiche),
  // Abrechnung am Laufende (Anzeige auf Game Over und Sieg), Zeit seit der Abrechnung
  mxLv: 1, mxPerks: null, xpRun: 0, xpLog: {}, xpRealms: [], mxResult: null, mxShowT: 0,
  // Ruhmestaten (js/deeds.js): Laufzustand, Warteschlange und laufende Plakette im HUD, neue Taten dieses Laufs (Laufende),
  // Bildschirm { tab, sel, top, from }
  deedRun: null, deedPops: [], deedPop: null, deedNew: [], deedsView: null,
  // Stand mitten im Lauf (EP-Leiste im HUD): Grad und Ruhmessterne live, Aufstiegs-Meldung { rank, star, unlocks, t },
  // Aufblitzen der Leiste bei neuen EP
  mxLive: 1, mxStarsLive: 0, mxUp: null, mxXpShown: 0, mxXpFlash: 0,
  boonRollT: 0,         // Aufblitzen nach dem Neu-Würfeln
  gold: 0, coins: [],   // Gold des Laufs, liegende Münzen (js/shop.js)
  merchant: null,       // Händler in der Arena: { x, cart: Seite des Karrens (±1), t, state: arrive | idle | leave, greet }
  overLine: null,       // Zeile im Todesbild: { key, i } (pickOverLine)
  bark: null,           // Satz des Barbaren über der Figur: { key, i, t, wait } (bark, updateBark)
  gate: null,           // Tor zum nächsten Abschnitt: { x, t, state: open | idle | enter, biome }
  shopTab: 0, shopSel: 0, shopTop: 0, shopSelBy: {}, shopFlash: null,   // Reiter, Auswahl, erste sichtbare Zeile (je Reiter gemerkt), Kauf-/Verweigerungsblitz { id, t, ok }
  shopSeen: [], shopRollT: 0,   // Auslage des letzten Händlers (kommt seltener wieder), Würfel-Wackeln der Liste
  statusTab: 0, statusSel: 0, statusTop: 0,   // Status-Bildschirm (js/status.js): Reiter, Auswahl, erste sichtbare Zeile
  statsTab: 0,                                // Statistik (js/stats.js): gewählter Reiter
  mxView: null,                               // Meisterschaft im Hauptmenü (js/mastery.js): { hero, sel, top }
  gaveUp: false,                              // Lauf wurde aufgegeben (Statistik: aufgegeben statt gefallen)
  lastFoe: null,                              // Gegnerart des letzten Treffers (Statistik: Todesursache)
  mosaicT: 0,                                 // SNES-Mosaik beim Zustandswechsel
  crt: Store.get('baalbarian.crt', true),      // Röhren-Filter (Scanlines)
  entry: null,          // Namenseingabe für die Ruhmeshalle: { name, rank }
  newRank: -1,          // frisch eingetragene Zeile (hervorgehoben)
  scoresFrom: 'TITLE',  // woher die Ruhmeshalle geöffnet wurde (TITLE / GAME_OVER)
  scoresTab: 0, newRankTab: 0,   // Ruhmeshalle: Reiter (0 Blutarena, 1 Abgrund), Tafel der frisch eingetragenen Zeile
  bindingsFrom: 'OPTIONS', // woher die Tastenbelegung geöffnet wurde
  optionsFrom: 'TITLE', // woher die Optionen geöffnet wurden (TITLE / PAUSED)
  controlsFrom: 'SELECT', // SELECT = vor dem Kampf, PAUSED / OPTIONS = nur ansehen
  controlsPage: 0,        // Steuerungs-Tafel: Seite (0 Dein Barbar, 1 Die Feinde, 2 Überleben)
  storyPending: false,  // „Kampf beginnen“ im Hauptmenü: nach der Barbarenwahl folgt das Storybild
  story: { kind: 'intro', page: 0, t: 0, clock: 0, len: 1 },   // Storybild: Art (intro / ash / dream / normal / throne / shatter), Seite, Schreibzeit, Zeit seit Seitenbeginn, Standzeit
  menuSel: { main: 0, options: 0, pause: 0, confirm: 0, over: 0 },   // Auswahl je Menü (js/menu.js)
  confirm: null,        // offene Rückfrage – Pause: 'giveUp' („Lauf aufgeben?“) oder 'saveQuit' („Speichern & Beenden?“);
                        // Zurücksetzen: 'resetStats' | 'resetScores' | 'resetAll'
  bind: { tab: 0, row: 0, col: 0, capturing: false, page: 'keyboard' },   // Auswahl im Belegungsmenü; Zeile 0 = Seite (page → BIND_PAGES), tab → BIND_TABS
  hero: heroId(Store.get('baalbarian.hero', 'sword')),   // gewählter Barbar (HEROES in js/config.js)
  // Bosse & New Game+
  stage: 'wave',        // 'wave' = Wellen, 'boss' = Bosskampf, 'after' = Boss besiegt (Segen, Händler, Tor)
  boss: null,           // laufender Boss (js/bosses.js)
  ng: 0,                // New-Game+-Stufe (0 = erster Durchlauf, höchstens NG_MAX); im Endlosen Abstieg min(Kreis − 1, NG_MAX)
  mode: 'arena',        // Spielart: 'arena' = Blutarena, 'endless' = Endloser Abstieg (Kreise ohne Ende)
  circle: 1,            // Endloser Abstieg: laufender Kreis (g.wave zählt die Welle im Kreis, absWave() durchgehend)
  circlePending: false, // Endloser Abstieg: Baal gestürzt, Segen und Fluchwahl stehen noch aus
  circleGate: false,    // Endloser Abstieg: Händler und Tor in den neuen Kreis (g.circle zählt schon den neuen)
  clears: 0,            // vollendete Durchläufe dieses Laufs (Abspann gesehen)
  startTier: 0,         // gewählte Startstufe des nächsten Laufs (Stufenwahl, js/menu.js MENUS.tier)
  runId: '',            // Kennung des Laufs für die Ruhmeshalle (ein Eintrag je Lauf)
  runName: null,        // Name, unter dem der Lauf schon eingetragen ist
  runTime: 0,           // gespielte Zeit des Laufs (s)
  bossesSlain: [],      // besiegte Bosse dieses Durchlaufs: [{ id, time }]
  runBosses: [],        // besiegte Bosse des ganzen Laufs über alle NG+-Stufen (Bossparade im Abspann): [{ id, time, ng }]
  bossStart: 0,         // runTime beim Beginn des laufenden Bosskampfs
  ending: null,         // nach NG+2 gewähltes Ende: 'throne' | 'shatter'
  credits: null,        // Abspann: { t, kind: 'normal' | 'throne' | 'shatter' } (js/credits.js)
  trueEnd: ((v) => (v === 'throne' || v === 'shatter' ? v : null))(Store.get('baalbarian.trueEnd', null)),   // wahres Ende schon einmal erreicht (Abzeichen im Titel)

  tokensFree() {
    let used = 0;
    for (const e of this.enemies) if (e.hasToken && !e.dead) used++;
    return this.attackers() - used;
  },
  // Angriffsdirektor (DIRECTOR, Werte je Stufe über tierAI): Luft zum Atmen nach einem Treffer oder bei wenig Leben,
  // mehr Druck, wer dominiert – und im Albtraum im Herzschlag (Herzschlag der Horde, nicht im Bosskampf).
  // Vergebene Token bleiben – es werden nur keine neuen ausgegeben.
  attackers() {
    const p = this.player, A = tierAI();
    const base = this.diff.attackers + curseV('restless') + (this.rallyT > 0 ? 1 : 0);   // Fluch Unruhe, Schlachtruf (Gebieter)
    if (p.hp < p.maxHp * A.lowHp || this.reliefT > 0) return Math.max(1, base - 1);
    if (this.comboHits >= A.dominate && p.calmT >= DIRECTOR.calm && p.hp > p.maxHp * 0.5) return base + 1;
    if (A.beat > 0 && !this.boss) {
      const b = tierBeat(this.time);
      if (b < A.beat || b > TIER_BEAT - A.beat) return base + 1;
    }
    return base;
  },
  meleeGapT: 0,         // Staffelung der Nahkampf-Angriffe (MOB.stagger)
  jostleCd: { '-1': 0, '1': 0 },   // Gedränge: Pause je Seite des Barbaren bis zum nächsten Manöver (updateJostle)
  reliefT: 0,          // Angriffsdirektor: Atempause nach einem vollen Treffer
  rallyT: 0,           // Schlachtruf eines Gebieters (Champion-Affix): so lange ein Angriffs-Token mehr
  pincer: null,         // laufender Zangenschlag (Hart): { a, b, sa, sb, t } – siehe updatePincer (js/entities.js)
  pincerFx: null,       // Bodenstrich des ausgelösten Zangenschlags: { a, b, t, dur }
  ashes: [],            // Aschenacht: Aschehäufchen und Überreste (js/traits.js)
  realmOrder: null,     // Reichsfolge dieses Durchgangs (js/biomes.js): gegangener Pfad + vorläufige Plätze, die Portale tauschen
  offer: null,          // Portalwahl am Abschnittsende: { ns, list, lie, rerolled } – der Runenstein hält sie fest
  visited: {},          // Reiche, die dieser Lauf betreten hat (über alle NG+-Stufen): id → laufende Nummer
  visitSeq: 0,
  lied: false,          // Trugportal durchschritten: das nächste Reichsbanner verrät die Täuschung
  soulSwap: null,       // Baals Traum: Gegnertyp → Typ, dessen Eigenheit er trägt (js/traits.js), sonst null
  soulSeen: {},         // Baals Traum: Typen, deren fremde Seele die Rune schon gezeigt hat
  shadowDone: {},       // Baals Traum: Reiche, in denen der Schattenbarbar schon auftrat (js/shadow.js)
  tribunalDone: false,  // Schattentribunal: in diesem Durchgang schon gekommen (js/shadow.js, im Runenstein gesichert)
  tribunalAt: 0,        // Asche-Regel: Welle des Tribunals im laufenden Reich (0 = keine)
  tribunal: null,       // laufendes Tribunal: { hurt, since, n } (tribunalTick)
  boltFlash: 0,         // Aufblitzen beim Blitzschlag
  marks: [],            // Bodenspuren (addMark in js/entities.js), nur Optik
  shocks: [], debris: [],   // Druckwellen und Trümmer (addShock, addDebris in js/entities.js), nur Optik
  blasts: [],           // Explosionen der letzten Sekunde { x, r, at (g.time), col } – nur für ihr Licht
  pincerT: 0,           // Abklingzeit bis zum nächsten Zangenschlag
  takeToken(e) {
    if (!this.canToken(e)) return false;
    e.hasToken = true;
    return true;
  },
  // bekäme e jetzt ein Token? (ohne es zu nehmen; Enemy.think entscheidet damit, ob er vorrückt)
  canToken(e) {
    if (e.hasToken) return true;
    if (this.tokensFree() <= 0) return false;
    // Zange: greift auf dieser Seite schon ein Nahkämpfer an und wartet drüben einer, geht das Token dorthin
    if (!e.T.ranged && !e.bounty) {
      const px = this.player.x, side = e.x >= px ? 1 : -1;
      const melee = (o) => o !== e && !o.dead && !o.bounty && !o.duelist && !o.T.ranged;   // der Schatten kämpft außerhalb des Pools
      const busyHere = this.enemies.some((o) => melee(o) && o.hasToken && (o.x >= px ? 1 : -1) === side);
      if (busyHere && this.enemies.some((o) => melee(o) && !o.hasToken && o.state === 'move' && (o.x >= px ? 1 : -1) !== side)) return false;
    }
    return true;
  },
};

g.player.hero = g.hero;   // das Titelbild zeigt den zuletzt gewählten Barbaren
Deeds.init();             // Ruhmestaten: Altstand einmalig nachträglich freischalten

function setState(s) {
  const prev = g.state;
  g.state = s; g.stateT = 0;
  if (s === 'TITLE') g.biome = 'ruins';          // Titelbild zeigt immer die Ruinen
  g.mosaicT = Render.MOSAIC_DUR;
  if (s !== 'GAME_OVER' && s !== 'VICTORY') Input.typing = false;
  // frisch geöffnete Menüs beginnen oben, Rückkehr aus Untermenüs behält die Auswahl
  if (s === 'PAUSED') { g.confirm = null; if (prev === 'PLAYING') g.menuSel.pause = 0; }
  if (s === 'GAME_OVER' && prev !== 'SCORES') g.menuSel.over = 0;
  if (s === 'VICTORY' && prev !== 'SCORES') g.menuSel.victory = 0;
  if (s === 'ENDING') g.menuSel.ending = 0;
  if (s === 'DESCENT') g.menuSel.descent = 0;
  if (s === 'TIER' && prev === 'SELECT') g.menuSel.tier = Math.max(0, tierList().indexOf(Store.get('baalbarian.startTier', 0)));
  canvas.style.cursor = s === 'PLAYING' ? 'none' : '';   // Zeiger nur in Menüs
}

// Ruhmeshalle: aus dem Hauptmenü der zuletzt gewählte Reiter, nach einem Lauf die Tafel seines Modus
function openScores(from) {
  g.scoresFrom = from;
  if (from !== 'TITLE') g.scoresTab = isEndless() ? 1 : 0;
  g.newRankTab = g.scoresTab;   // die frisch eingetragene Zeile gehört zu dieser Tafel
  setState('SCORES');
}

/* ---------- Tastenbelegung ---------- */
function openBindings(from) {
  g.bindingsFrom = from;
  g.bind.tab = 0; g.bind.row = 0; g.bind.col = 0; g.bind.capturing = false;
  g.bind.page = Controls.mode;
  setState('BINDINGS');
}

// Seite des Belegungsmenüs = Steuerungsmodus (Tastatur / Tastatur + Maus / Controller)
function bindPageTo(dir) {
  toggleControlMode(dir);
  g.bind.page = Controls.mode;
}

// Von wo aus das Belegungsmenü letztlich erreicht wurde (TITLE / PAUSED / SELECT) – aus der Steuerung zählt deren Herkunft
// Von wo aus die Steuerung letztlich erreicht wurde: aus den Optionen zählt deren Herkunft (TITLE / PAUSED)
const controlsOrigin = () => (g.controlsFrom === 'OPTIONS' ? g.optionsFrom : g.controlsFrom);
const bindingsOrigin = () => (g.bindingsFrom === 'CONTROLS' ? controlsOrigin() : g.optionsFrom);

// Aktionen des gewählten Reiters im Belegungsmenü
const bindActions = () => BIND_TABS[g.bind.tab].actions;

function bindTabTo(i) {
  const b = g.bind, n = BIND_TABS.length;
  i = (i + n) % n;
  if (i === b.tab) return;
  b.tab = i;
  b.row = Math.min(b.row, bindActions().length);
  Sfx.select();
}

function cancelCapture() {
  Input.capture = null;
  g.bind.capturing = false;
}

function startCapture() {
  const b = g.bind;
  const action = bindActions()[b.row - 1], slot = b.col;
  Sfx.select();
  b.capturing = true;
  Input.captureMouse = b.page === 'mouse';
  Input.capture = (code, key) => {
    b.capturing = false;
    if (code === 'Escape' || code === 'PadMenu') { Sfx.select(); return; }
    const err = Controls.assign(action, slot, code, key, b.page);
    if (err) { Sfx.denied(); g.toast = { text: tr(err), t: 1.8 }; return; }
    Sfx.select();
    const from = Controls.movedFrom;
    if (from) g.toast = { text: tr('toast.bindMoved', { key: Controls.label(code), from: tr('bind.action.' + from) }), t: 2.2 };
  };
}

function resetBindings() {
  Controls.resetPage(g.bind.page);
  Sfx.select();
  g.toast = { text: tr('toast.bindReset', { mode: tr('mode.' + g.bind.page) }), t: 1.8 };
}

function updateBindings() {
  const b = g.bind;
  if (b.capturing) return;              // der nächste Code geht an Input.capture
  const rows = bindActions().length + 1;
  // Maus: Zeile 0 = Modus, sonst Zelle (Zeile, Spalte)
  const hov = Hits.hover('bind');
  if (hov && (hov.i !== b.row || (hov.i > 0 && hov.col !== b.col))) {
    b.row = hov.i; if (hov.i > 0) b.col = hov.col;
    Sfx.select();
  }
  const click = Hits.click('bind');
  const link = Hits.click('bindLinks');
  const tabClick = Hits.click('bindTab');
  if (tabClick) bindTabTo(tabClick.i);
  else if (Input.wasPressed(KEYS.bindTab)) bindTabTo(b.tab + (Input.wasPressed(['PadLB']) ? -1 : 1));
  else if (click) {
    b.row = click.i;
    if (click.i === 0) bindPageTo(1);
    else { b.col = click.col; startCapture(); }
  } else if (link) {
    if (link.id === 'reset') resetBindings();
    else { Sfx.select(); setState(g.bindingsFrom); }
  } else if (navPressed('Up') || Input.wasPressed(['WheelUp'])) { b.row = (b.row + rows - 1) % rows; Sfx.select(); }
  else if (navPressed('Down') || Input.wasPressed(['WheelDown'])) { b.row = (b.row + 1) % rows; Sfx.select(); }
  else if (navPressed('Left') || navPressed('Right')) {
    if (b.row === 0) bindPageTo(navPressed('Left') ? -1 : 1);
    else { b.col = navPressed('Left') ? 0 : 1; Sfx.select(); }
  } else if (Input.wasPressed(KEYS.start)) {
    if (b.row === 0) bindPageTo(1);
    else startCapture();
  } else if (Input.wasPressed(KEYS.clear) && b.row > 0) {
    Controls.assign(bindActions()[b.row - 1], b.col, null, null, b.page);
    Sfx.select();
  } else if (Input.wasPressed(KEYS.resetBinds)) {
    resetBindings();
  } else if (Input.wasPressed(KEYS.back)) {
    Sfx.select();
    setState(g.bindingsFrom);
  }
}

// Händler ansprechen / durchs Tor treten: ENTER (fest) oder die Aktion „interact“
// (A zählt hier nicht – auf dem Pad ist es der Sprung)
const interactPressed = () => Input.wasPressed(KEYS.start.filter((c) => !isPadCode(c))) || Controls.pressed('interact');

/* ---------- Barbar wählen ---------- */
function selectHero(i) {
  const n = HERO_IDS.length;
  const id = HERO_IDS[((i % n) + n) % n];
  if (id === g.player.hero) return;
  g.player.hero = id;              // der Barbar in der Arena wechselt sofort
  g.player.animT = 0;
  Sfx.select();
}

// Palette wählen: gesperrte nur mit dem Verweigerungston (kein Name, keine Bedingung – nichts wird verraten)
function pickPalette(id) {
  const h = g.player.hero;
  if (id === Mastery.palette(h)) return;
  if (!Mastery.setPalette(h, id)) { Sfx.denied(); return; }
  Sfx.select();
}

// nächste errungene Palette in Richtung d (±1) für den gewählten Barbaren; null, wenn keine andere offen ist
function nextOpenPalette(d) {
  const h = g.player.hero, L = Mastery.PALETTES, at = L.indexOf(Mastery.palette(h));
  for (let k = 1; k < L.length; k++) { const id = L[(at + d * k + 2 * L.length) % L.length]; if (Mastery.paletteOpen(h, id)) return id; }
  return null;
}

// Barbar mit ←/→, Rad oder 1–4 wechseln (Barbarenwahl und Kampfweise)
function browseHeroes() {
  const i = HERO_IDS.indexOf(g.player.hero);
  if (navPressed('Left') || Input.wasPressed(['WheelUp'])) selectHero(i - 1);
  else if (navPressed('Right') || Input.wasPressed(['WheelDown'])) selectHero(i + 1);
  for (let k = 0; k < HERO_IDS.length; k++) {
    if (Input.wasPressed(['Digit' + (k + 1), 'Numpad' + (k + 1)])) selectHero(k);
  }
}

// gewählten Barbaren übernehmen und weiter zur Stufenwahl bzw. zum Start
function confirmHero() {
  g.hero = g.player.hero;
  Store.set('baalbarian.hero', g.hero);
  Sfx.select();
  if (isEndless()) { g.storyPending = false; beginFromTier(0); }   // Endloser Abstieg: keine Stufenwahl, kein Storybild
  else if (ngUnlocked() > 0) setState('TIER');   // freigeschaltete NG+-Stufe: erst die Startstufe wählen
  else beginFromTier(0);
}

// Kampfweise (Infobildschirm) öffnen bzw. schließen: I / Y, Hilfe-Taste, Rechtsklick
const heroInfoPressed = () => Input.wasPressed(KEYS.heroInfo) || Controls.pressed('help') || Input.wasPressed(['Mouse2']);
// Gestalt öffnen: G / RB (in der Gestalt selbst schließt nur G – RB blättert dort zum nächsten Barbaren)
const heroGuisePressed = () => Input.wasPressed(KEYS.heroGuise);

function updateSelect() {
  // Knöpfe „Kampfweise“ / „Gestalt“ unten auf einer Karte: vor dem Kartenklick prüfen, sonst bestätigte derselbe Klick den Barbaren
  const info = Hits.click('heroInfoCard');
  if (info) { selectHero(info.i); Sfx.select(); setState('HEROINFO'); return; }
  const guise = Hits.click('heroGuiseCard');
  if (guise) { selectHero(guise.i); openGuise(); return; }
  const hov = Hits.hover('hero'), click = Hits.click('hero');
  if (hov) selectHero(hov.i);
  if (click) selectHero(click.i);
  browseHeroes();
  if (heroInfoPressed()) { Sfx.select(); setState('HEROINFO'); return; }
  if (heroGuisePressed()) { openGuise(); return; }
  // schneller Farbwechsel: ↑/↓ springt zur nächsten errungenen Palette; gesperrte werden nie angewählt
  if (navPressed('Up') || navPressed('Down')) {
    const next = nextOpenPalette(navPressed('Up') ? -1 : 1);
    if (next) pickPalette(next);
  }
  if (Input.wasPressed(KEYS.start) || Controls.pressedKey('slash') || click) confirmHero();
  else if (Input.wasPressed(KEYS.back)) {
    g.player.hero = g.hero;        // abgebrochen: bisherige Wahl bleibt
    Sfx.select();
    setState('TITLE');
  }
}

/* ---------- Kampfweise: Infobildschirm zum Barbaren (aus der Barbarenwahl) ----------
   ←/→ blättert durch die Barbaren, ENTER / Hieb wählt ihn, G / RB öffnet die Gestalt,
   ESC / I / Y / Rechtsklick führt zurück zur Wahl */
function updateHeroInfo() {
  const link = Hits.click('heroInfoLinks');
  if (link && link.id === 'prev') selectHero(HERO_IDS.indexOf(g.player.hero) - 1);
  else if (link && link.id === 'next') selectHero(HERO_IDS.indexOf(g.player.hero) + 1);
  else browseHeroes();
  if ((link && link.id === 'guise') || heroGuisePressed()) openGuise();
  else if ((link && link.id === 'pick') || Input.wasPressed(KEYS.start) || Controls.pressedKey('slash')) confirmHero();
  else if ((link && link.id === 'back') || Input.wasPressed(KEYS.back) || heroInfoPressed()) { Sfx.select(); setState('SELECT'); }
}

/* ---------- Gestalt: Farben des Barbaren und Beiname (aus Barbarenwahl und Kampfweise) ----------
   Zeile 0: die fünf Paletten des Barbaren (gesperrte sind „???“-Plätze ohne jeden Hinweis).
   Zeile 1: Beinamen – „keiner“ und alle errungenen (gilt für alle Barbaren).
   ←/→/↑/↓ bewegen den Zeiger, ENTER / Hieb / Klick legt an; 1–4, Rad, LB/RB und ◀ ▶ wechseln den Barbaren;
   I / Y öffnet die Kampfweise; ESC / B / G / Rechtsklick führt zurück zur Wahl. */
const GUISE_COLS = 3;   // Spalten im Beinamen-Raster
const guiseTitles = () => [null, ...DEEDS.filter((d) => d.title && Deeds.has(d.id)).map((d) => d.id)];

function guiseReset() {
  g.guise = { row: 0, i: Math.max(0, Mastery.PALETTES.indexOf(Mastery.palette(g.player.hero))) };
}
function openGuise() {
  guiseReset();
  Sfx.select();
  setState('GUISE');
}

function guiseAct(row, i) {
  if (row === 0) {
    const id = Mastery.PALETTES[i];
    if (!Mastery.paletteOpen(g.player.hero, id)) { Sfx.denied(); return; }
    pickPalette(id);
    return;
  }
  const id = guiseTitles()[i];
  if (id === undefined || id === Deeds.title()) return;
  Deeds.setTitle(id);
  Sfx.select();
  g.toast = { text: id ? tr('deeds.titleOn', { name: tr('deed.title.' + id) }) : tr('deeds.titleOff'), t: 1.8 };
}

function updateGuise() {
  const v = g.guise || (guiseReset(), g.guise), titles = guiseTitles(), nP = Mastery.PALETTES.length;
  // Barbar wechseln (Zeiger springt auf dessen getragene Palette, im Beinamen-Raster bleibt er stehen)
  const before = g.player.hero, link = Hits.click('guiseLinks');
  const i0 = HERO_IDS.indexOf(g.player.hero);
  if (link && link.id === 'prev') selectHero(i0 - 1);
  else if (link && link.id === 'next') selectHero(i0 + 1);
  else if (Input.wasPressed(['WheelUp', ...KEYS.groupPrev])) selectHero(i0 - 1);
  else if (Input.wasPressed(['WheelDown', ...KEYS.groupNext])) selectHero(i0 + 1);
  for (let k = 0; k < HERO_IDS.length; k++) if (Input.wasPressed(['Digit' + (k + 1), 'Numpad' + (k + 1)])) selectHero(k);
  if (g.player.hero !== before && v.row === 0) v.i = Math.max(0, Mastery.PALETTES.indexOf(Mastery.palette(g.player.hero)));

  // Zeiger: Maus (Platz unter dem Zeiger) oder Pfeile
  const hov = Hits.hover('guiseSlot');
  if (hov) { v.row = hov.row; v.i = hov.i; }
  const len = v.row === 0 ? nP : titles.length;
  if (navPressed('Left')) { v.i = (v.i - 1 + len) % len; Sfx.select(); }
  else if (navPressed('Right')) { v.i = (v.i + 1) % len; Sfx.select(); }
  else if (navPressed('Down') && v.row === 0) { v.row = 1; v.i = Math.min(Math.floor(v.i * GUISE_COLS / nP), titles.length - 1); Sfx.select(); }
  else if (navPressed('Down') && v.i + GUISE_COLS < titles.length) { v.i += GUISE_COLS; Sfx.select(); }
  else if (navPressed('Up') && v.row === 1) {
    if (v.i >= GUISE_COLS) v.i -= GUISE_COLS;
    else { v.row = 0; v.i = Math.min(Math.round(v.i * nP / GUISE_COLS), nP - 1); }
    Sfx.select();
  }
  v.i = clamp(v.i, 0, (v.row === 0 ? nP : titles.length) - 1);

  const click = Hits.click('guiseSlot');
  if (click) { v.row = click.row; v.i = click.i; guiseAct(v.row, v.i); return; }
  if (Input.wasPressed(KEYS.start) || Controls.pressedKey('slash')) { guiseAct(v.row, v.i); return; }
  if ((link && link.id === 'info') || Input.wasPressed(KEYS.heroInfo)) { Sfx.select(); setState('HEROINFO'); return; }
  if ((link && link.id === 'fight')) { confirmHero(); return; }
  if ((link && link.id === 'back') || Input.wasPressed(KEYS.back) || Input.wasPressed(['KeyG', 'Mouse2'])) { Sfx.select(); setState('SELECT'); }
}

/* ---------- Startstufe wählen (nur mit freigeschalteter NG+-Stufe) ----------
   Normal = frischer Lauf, NG+N = Lauf beginnt dort mit dem gespeicherten Stand (siehe NG+-Erbe). */
function tierList() {
  const list = [0];
  for (let n = 1; n <= NG_MAX; n++) if (loadNgStart(n)) list.push(n);
  return list;
}

// Startstufe festlegen; Storybild nur beim frischen Lauf aus dem Hauptmenü, sonst die Steuerung
function beginFromTier(tier) {
  g.startTier = tier;
  if (g.storyPending && tier === 0) openStory('intro');
  else { g.storyPending = false; openControls('SELECT'); }
}

function chooseTier(tier) {
  Store.set('baalbarian.startTier', tier);
  Sfx.select();
  beginFromTier(tier);
}

function updateTier() {
  if (menuNav('tier', MENUS.tier()) === 'back') { Sfx.select(); setState('SELECT'); }
}

/* ---------- Storybilder ----------
   intro: nach der Barbarenwahl (nur beim Start aus dem Hauptmenü), danach die Steuerung.
   ash / dream: beim Übergang in Hart (Aschenacht) bzw. Albtraum (Baals Traum) nach dem Abspann, danach die Stufe.
   Beim Start einer Stufe aus der Stufenwahl entfallen sie (wie die Einleitung bei „Erneut kämpfen“).
   normal / throne / shatter: nach Baal bzw. nach der Schicksalswahl, danach der Abspann.
   Eine Seite = eine oder mehrere Zeilen, die Zeichen für Zeichen geschrieben werden. */
function storyPages(kind) {
  const hero = tr('hero.' + heroId(g.player.hero) + '.name');
  const fill = (str) => str.replace('{hero}', hero);
  if (kind === 'intro') return tr('story.lines').map((ln) => [fill(ln)]);
  if (kind === 'ash' || kind === 'dream') return tr('story.' + kind + '.lines').map((ln) => [fill(ln)]);
  // Epilog des Abspanns: Leerzeilen trennen die Strophen
  const pages = [[]];
  for (const ln of tr('credits.epilogue.' + kind)) {
    if (ln) pages[pages.length - 1].push(fill(ln));
    else if (pages[pages.length - 1].length) pages.push([]);
  }
  return pages.filter((p) => p.length);
}
// Zeichen einer Seite inklusive Zeilenwechsel (so zählt auch drawStory)
const storyChars = (page) => page.reduce((n, ln) => n + [...ln].length + 1, -1);
// normales Ende, letzte Seite: Baals Herz schlägt in der Asche, immer schneller (Schläge seit Seitenbeginn)
const storyHeart = (t) => 0.7 * t + 0.1 * t * t;
// Standzeit einer Seite, die zur Zeit at (seit Beginn der Sequenz) aufschlägt: STORY_BARS Takte bis zum Taktanfang, damit das nächste
// Bild mit der Musik wechselt. Wer von Hand mitten im Takt blättert, bekommt bis zu einem halben Takt mehr oder weniger
function storyLen(kind, page, at) {
  const end = Math.ceil(at / STORY_BAR + STORY_BARS - 0.5 - 1e-6) * STORY_BAR;
  return Math.max(end - at, storyChars(storyPages(kind)[page]) * STORY_CHAR + STORY_HOLD);
}

function openStory(kind) {
  if (kind === 'intro') g.storyPending = false;
  g.story = { kind, page: 0, t: 0, clock: 0, len: storyLen(kind, 0, 0) };
  setState('STORY');
  if (kind === 'intro' || kind === 'normal' || kind === 'ash' || kind === 'dream') Sfx.omen();
}
const ngStory = (kind) => kind === 'ash' || kind === 'dream';

function finishStory() {
  const kind = g.story.kind;
  if (kind === 'intro') { openControls('SELECT'); return; }
  if (ngStory(kind)) { beginNgStage(); return; }
  g.credits = { t: 0, kind, len: 2000 };
  setState('CREDITS');
}

// Geräusche der Storybilder (Bild dazu: js/storyart.js); t0 → t1 = Uhr der Seite
function storySounds(s, t0, t1) {
  // Aschenacht: Donner zu Beginn jeder Seite · Baals Traum: der Herzschlag schlägt alle vier Sekunden
  if (s.kind === 'ash' && t0 <= 0.05 && t1 > 0.05 && s.page !== 2) Sfx.thunder();
  if (s.kind === 'ash' && (s.page === 0 || s.page === 4) && t0 < STORY_LATE && t1 >= STORY_LATE) Sfx.thunder(0.6);   // zweiter Blitz, der Donner rollt nach
  if (s.kind === 'ash' && s.page === 2 && Math.floor(t0 / STORY_BEAT) < Math.floor(t1 / STORY_BEAT)) Sfx.heartbeat();
  if (s.kind === 'dream' && tierBeat(g.time) < STEP) Sfx.heartbeat(s.page >= 3);
  if (s.kind === 'shatter' && s.page === 1 && t0 < STORY_STRIKE && t1 >= STORY_STRIKE) { Sfx.smash(); Sfx.boom(); }
  if (s.kind === 'normal' && s.page === 2 && Math.floor(storyHeart(t0)) < Math.floor(storyHeart(t1))) Sfx.land();
}

// ENTER / Klick: Seite fertig schreiben, sonst nächste Seite; ESC überspringt; sonst läuft es von selbst
function updateStory(dt) {
  const s = g.story, pages = storyPages(s.kind), last = s.page >= pages.length - 1;
  // clock läuft auf jeder Seite stetig weiter; t springt vor, wenn man den Text vorzeitig fertig schreiben lässt
  const t0 = s.clock;
  s.t += dt; s.clock += dt;
  storySounds(s, t0, s.clock);
  const typed = storyChars(pages[s.page]) * STORY_CHAR;
  const next = () => {
    if (last) finishStory();
    else { s.page++; s.t = 0; s.clock = 0; s.len = storyLen(s.kind, s.page, g.stateT); }
  };
  if (g.stateT > 0.3) {
    if (Input.wasPressed(KEYS.back)) { Sfx.select(); finishStory(); return; }
    if (Input.wasPressed(KEYS.start) || Controls.pressed('slash') || Hits.click('story')) {
      if (s.t < typed) s.t = typed;
      else { Sfx.select(); next(); }
      return;
    }
  }
  if (s.clock >= s.len) next();
}

/* ---------- Ruhmeshalle ----------
   Namenseingabe per Tastatur; mit dem Controller (zuletzt benutztes Gerät) eine Buchstabenauswahl:
   Steuerkreuz/Stick wählt, A setzt das Zeichen, X löscht, Start oder „✓“ meißelt ein, B verzichtet. */
const NAME_GRID = [
  [...'ABCDEFGHIJKLM'],
  [...'NOPQRSTUVWXYZ'],
  [..."0123456789-.'"],
  ['space', 'del', 'ok'],      // Sonderfelder (Beschriftung: name.space / name.del / name.ok)
];
const namePicker = () => Controls.padView();

// Bewegen und Auswählen; Zeichen gehen über Input.typed in die normale Eingabe. Rückgabe true = bestätigt
function updateNamePicker() {
  const cur = g.entry.cur;
  const row = (r) => NAME_GRID[(r + NAME_GRID.length) % NAME_GRID.length];
  const moveRow = (d) => {
    const from = NAME_GRID[cur.r], to = row(cur.r + d);
    // Spalte anteilig übernehmen (die Zeile mit den Sonderfeldern ist kürzer)
    cur.c = Math.min(to.length - 1, Math.floor((cur.c + 0.5) * to.length / from.length));
    cur.r = (cur.r + d + NAME_GRID.length) % NAME_GRID.length;
    Sfx.select();
  };
  const moveCol = (d) => { const n = NAME_GRID[cur.r].length; cur.c = (cur.c + d + n) % n; Sfx.select(); };
  if (Input.wasPressed(KEYS.menuUp)) moveRow(-1);
  else if (Input.wasPressed(KEYS.menuDown)) moveRow(1);
  else if (Input.wasPressed(KEYS.menuLeft)) moveCol(-1);
  else if (Input.wasPressed(KEYS.menuRight)) moveCol(1);
  if (Input.wasPressed(KEYS.nameDel)) Input.typed.push('\b');
  if (Input.wasPressed(KEYS.nameChar)) {
    const cell = NAME_GRID[cur.r][cur.c];
    if (cell === 'ok') return true;
    Input.typed.push(cell === 'del' ? '\b' : cell === 'space' ? ' ' : cell);
  }
  return false;
}

function updateNameEntry() {
  const en = g.entry;
  const picked = namePicker() && updateNamePicker();
  for (const ch of Input.typed) {
    if (ch === '\b') en.name = [...en.name].slice(0, -1).join('');
    else if ([...en.name].length < Scores.NAME_MAX && Scores.isNameChar(ch)) {
      if (ch === ' ' && (en.name === '' || en.name.endsWith(' '))) continue;
      en.name += ch;
    }
  }
  const from = g.state;      // GAME_OVER oder VICTORY
  if (picked || Input.wasPressed(KEYS.nameOk)) {
    const name = Scores.sanitizeName(en.name);
    Store.set('baalbarian.name', name);
    g.runName = name;
    g.newRank = Scores.of(g.mode).upsert(runEntry(name));
    g.entry = null;
    Sfx.select();
    openScores(from);
  } else if (Input.wasPressed(KEYS.back)) {
    g.entry = null;
    Sfx.select();
    openScores(from);
  }
}

// Eintrag dieses Laufs für die Ruhmeshalle; path = die schon betretenen mittleren Reiche des laufenden Durchgangs
// (die Plätze hinter dem laufenden Reich sind nur vorläufig belegt)
// Endloser Abstieg: durchgehende Welle, Kreis, Fluchstufen und Zehnte statt Abspann und Ende (Tafel „Abgrund“)
function runEntry(name) {
  const order = realmOrder(), at = order.indexOf(g.biome);
  const e = {
    name, score: g.score, wave: absWave(), kills: g.kills, combo: g.bestMult, hero: g.player.hero, date: new Date().toISOString(),
    runId: g.runId, clears: g.clears, ending: g.ending,
    path: order.slice(1, at < 0 ? 1 : Math.min(4, at + 1)),
    lv: g.mxLv, stars: Mastery.stars(g.player.hero),
    title: Deeds.title(),   // Beiname (Ruhmestaten), als Tat-id
  };
  if (isEndless()) Object.assign(e, { circle: g.circle, curses: Boons.curseLevels(g.player), tithes: g.player.mods.tithes | 0 });
  return e;
}

// Lauf eintragen (Tod oder Abspann). Steht er schon in der Ruhmeshalle (New Game+), wird der Eintrag
// still aktualisiert; sonst fragt die Namenseingabe, sofern die Punkte reichen.
function recordRun() {
  g.entry = null; g.newRank = -1;
  if (g.practice) { g.newRecord = false; return; }
  const board = Scores.of(g.mode);
  if (isEndless()) {   // Endloser Abstieg: eigene Tafel und eigener Wellenrekord (Zeile der Kachel), durchgehend gezählt
    g.newRecord = g.score > board.best();
    const best = endlessBest();
    if (absWave() > best.wave) Store.set(ENDLESS_BEST_KEY, { wave: absWave(), circle: g.circle });
  } else {
    g.newRecord = g.score > g.highscore;
    if (g.newRecord) { g.highscore = g.score; Store.set('baalbarian.highscore', g.highscore); }
    if (g.wave > g.bestWave) { g.bestWave = g.wave; Store.set('baalbarian.bestwave', g.bestWave); }
  }
  if (g.runName !== null && board.findRun(g.runId)) g.newRank = board.upsert(runEntry(g.runName));
  else if (board.qualifies(g.score)) g.entry = { name: Scores.sanitizeName(Store.get('baalbarian.name', '')), rank: board.rankFor(g.score) + 1, cur: { r: 0, c: 0 } };
}

function importDone(n, stats, mastery, deeds) {
  if (n < 0) { g.toast = { text: tr('toast.importError'), t: 2.2 }; return; }
  g.newRank = -1;
  const text = n === 0 ? tr('toast.importNone') : n === 1 ? tr('toast.importedOne') : tr('toast.imported', { n: fmtInt(n) });
  const extra = [stats ? tr('toast.statsMerged') : null, mastery ? tr('toast.masteryMerged') : null, deeds ? tr('toast.deedsMerged') : null].filter(Boolean);
  g.toast = { text: [text, ...extra].join('  ·  '), t: extra.length ? 3 : 2.2 };
  if (Scores.best() > g.highscore) { g.highscore = Scores.best(); Store.set('baalbarian.highscore', g.highscore); }
  if (Scores.bestWave() > g.bestWave) { g.bestWave = Scores.bestWave(); Store.set('baalbarian.bestwave', g.bestWave); }
  // Abstieg: Rekord der Kachel aus der eingelesenen Abgrund-Tafel und Statistik nachziehen
  const eb = endlessBest(), sb = Stats.data.best;
  let wave = Math.max(eb.wave, sb.endlessWave | 0), circle = Math.max(eb.circle, sb.endlessCircle | 0);
  for (const e of Scores.endless.list) {
    if ((e.wave | 0) > wave) wave = e.wave | 0;
    if ((e.circle | 0) > circle) circle = e.circle | 0;
  }
  if (wave > eb.wave) Store.set(ENDLESS_BEST_KEY, { wave, circle: Math.max(1, Math.min(circle, Math.ceil(wave / LAST_WAVE))) });
}

/* ---------- Durchlauf / Wellen ---------- */
// durchgehende Welle: im Endlosen Abstieg zählen die Kreise mit (Kreis II, erste Welle = 26), sonst die Welle selbst
const absWave = (w = g.wave) => (isEndless() ? (g.circle - 1) * LAST_WAVE + w : w);
// Name der laufenden Stufe: Blutarena „Hart“, Abstieg „Kreis III · Baals Traum“
function tierName() {
  if (!isEndless()) return tr('diff.' + g.ng);
  const rule = circleRule(g.circle);
  if (rule === 'none') return tr('circle.name', { n: roman(g.circle) });
  return tr('circle.nameRule', { n: roman(g.circle), rule: tr('circle.rule.' + rule) });
}

// Punkte samt New-Game+-Faktor; gibt die gutgeschriebenen Punkte zurück
// Endloser Abstieg: jede getragene Fluchstufe hebt den Punktefaktor um ENDLESS.cursePts;
// Heimsuchungen (js/hauntings.js): Lohn nach Gefahr, solange sie wirken
function addScore(g, n) {
  const curses = isEndless() ? 1 + ENDLESS.cursePts * Boons.curseLevels(g.player) : 1;
  const pts = Math.round(n * runTier().score * curses * hauntPay());
  g.score += pts;
  return pts;
}

// Arena für einen neuen Durchlauf räumen (Lauf-Beginn und New Game+)
function clearRunWorld() {
  g.enemies = []; g.arrows = []; g.particles = []; g.texts = []; g.portals = []; g.rings = []; g.banners = []; g.hazards = [];
  g.boss = null; g.stage = 'wave'; Arena.reset();
  g.captain = null; g.captainBar = null; g.captainDone = {};   // Champion-Hauptmann (js/captains.js)
  g.tribunal = null; g.tribunalDone = false; g.tribunalAt = 0;   // Schattentribunal (js/shadow.js)
  g.haunt = null; g.warpathDone = {};                            // Heimsuchungen (js/hauntings.js)
  g.bark = null;
  g.cam.x =clamp(g.player.x - VIEW_W / 2, 0, ARENA_W - VIEW_W);
  g.comboHits = 0; g.meleeGapT = 0; g.reliefT = 0; g.pincer = null; g.pincerFx = null; g.ashes = []; g.boltFlash = 0; g.blasts = []; g.marks = []; g.shocks = []; g.debris = [];
  g.shake = 0; g.hitstop = 0; g.hurtFlash = 0; g.deathT = 0;
  g.showHelp = false;
  g.biome = 'ruins'; g.nextBiome = 'ruins'; g.emitT = [];
  g.event = null; g.event2 = null; g.eventBag = []; g.eventWave = 0; g.eventCount = {}; g.bountyCaught = false; g.bonusBoon = false; g.boonExtra = false;
  g.incident = null; g.incidentLast = null; g.altar = null; g.wager = null; g.wagerChosen = false; g.props = [];
  g.boonT = 0; g.boonChoices = null; g.boonSel = 0; g.boonRare = false; g.boonFrom = 'WAVE'; g.boonRollT = 0;
  g.vowT = 0; g.vowPick = null; g.vow = null; g.vowAfter = false; g.vowRealm = 0;
  g.coins = []; g.merchant = null; g.gate = null; g.offer = null; g.lied = false; g.shopTab = 0; g.shopSel = 0; g.shopTop = 0; g.shopSelBy = {}; g.shopFlash = null; g.shopSeen = []; g.shopRollT = 0;
  g.statusTab = 0; g.statusSel = 0; g.statusTop = 0;
  g.bossesSlain = []; g.credits = null;
}

/* ---------- NG+-Erbe ----------
   Beim Eintritt in NG+N wird der Stand des Barbaren gespeichert (Segen, Lebensmaximum, Waren, Vorräte, Gold).
   Ein späterer Lauf kann direkt in dieser Stufe beginnen – mit genau diesem Stand, Punkte ab 0.
   Neues Erreichen überschreibt den Stand. Testläufe (?ng=…, ?wave=… usw.) speichern nichts. */
const NG_START_KEY = 'baalbarian.ngStart';

function saveNgStart(n) {
  if (g.practice || n < 1 || n > NG_MAX) return;
  const p = g.player, all = Store.get(NG_START_KEY, {}) || {};
  all[n] = {
    mods: JSON.parse(JSON.stringify(p.mods)), maxHp: p.maxHp, gear: { ...p.gear },
    potions: p.potions, phoenix: p.phoenix, dice: p.dice, gold: g.gold, mxHp: p.mx.hp,
    hero: p.hero, gameVersion: GAME_VERSION, bal: BALANCE_REV,
  };
  Store.set(NG_START_KEY, all);
}

// gespeicherter Stand einer Stufe, bereinigt (unbekannte Schlüssel fallen weg); ungültig → null
function loadNgStart(n) {
  const all = Store.get(NG_START_KEY, null);
  return cleanKit(all && typeof all === 'object' ? all[n] : null);
}

/* Balancing-Stand gesicherter Bausätze (NG+-Erbe, Runenstein): sie tragen ausgerechnete mods. Ist ihr Stand (bal)
   älter, werden die seither geänderten Werte je Segen-Stapel bzw. Warenstufe nachgerechnet:
   add = so viel je Stufe vom Wert abziehen (alt − neu), mul = Faktor je Stufe (neu / alt), hp = Lebensmaximum je Stufe weniger.
   Werte, die das Spiel zur Laufzeit aus Konstanten liest (Erstschlag, Fallwucht, Blutrausch, Vorräte …), brauchen nichts. */
const BALANCE_REV = 1;
const BALANCE_FIX = {
  1: [   // v0.9.7: Raserei, Krone des Zorns, Höllenstahl, Blutpakt, Hort, Gierbeutel, Abgrundsegen
    { stat: 'frenzy', boon: 'frenzy', add: 0.08 - 0.05 },
    { stat: 'frenzy', gear: 'wrathcrown', add: 0.04 - 0.025 },
    { stat: 'allDmg', gear: 'hellsteel', add: 0.2 - 0.12 },
    { stat: 'allDmg', gear: 'bloodpact', add: 0.35 - 0.25 },
    { stat: 'allDmg', boon: 'abyssmark', add: 0.1 - 0.06 },
    { stat: 'goldMul', boon: 'hoard', add: 0.1 - 0.07 },
    { stat: 'goldMul', gear: 'greed', add: 0.15 - 0.1 },
    { stat: 'goldMul', boon: 'goldmaw', add: 0.2 - 0.1 },
    { stat: 'dmgTaken', boon: 'soulplate', mul: 0.95 / 0.92 },
    { boon: 'undyingblood', hp: 25 - 20 },
  ],
};
function rebalanceKit(kit, bal) {
  for (let r = (Number.isFinite(bal) ? bal : 0) + 1; r <= BALANCE_REV; r++) {
    for (const f of BALANCE_FIX[r] || []) {
      const n = f.boon ? kit.mods.stacks[f.boon] || 0 : kit.gear[f.gear] || 0;
      if (!n) continue;
      if (f.add) kit.mods[f.stat] -= f.add * n;
      if (f.mul) kit.mods[f.stat] *= f.mul ** n;
      if (f.hp) kit.maxHp = Math.max(Math.round(PLAYER.maxHp * 0.5), kit.maxHp - f.hp * n);
    }
  }
  return kit;
}

// Stand des Barbaren (Segen, Lebensmaximum, Waren, Vorräte, Gold) bereinigen – für NG+-Erbe und Runenstein (js/checkpoint.js);
// ältere Balancing-Stände werden dabei nachgerechnet (rebalanceKit)
function cleanKit(s) {
  if (!s || typeof s !== 'object' || !s.mods || typeof s.mods !== 'object') return null;
  const num = (v, lo = 0) => (Number.isFinite(v) && v >= lo ? v : null);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const mods = newMods();
  for (const k of Object.keys(mods)) {
    if (k === 'stacks' || !own(s.mods, k)) continue;
    const v = s.mods[k];
    if (typeof v === typeof mods[k] && (typeof v !== 'number' || Number.isFinite(v))) mods[k] = v;
  }
  const st = s.mods.stacks && typeof s.mods.stacks === 'object' ? s.mods.stacks : {};
  for (const id of Object.keys(BOONS)) if (own(st, id) && num(st[id], 1) !== null) mods.stacks[id] = Math.floor(st[id]);
  const gear = {}, sg = s.gear && typeof s.gear === 'object' ? s.gear : {};
  for (const id of SHOP_IDS) if (own(sg, id) && num(sg[id], 1) !== null) gear[id] = Math.floor(sg[id]);
  const maxHp = num(s.maxHp, 1);
  if (maxHp === null) return null;
  return rebalanceKit({
    mods, maxHp, gear,
    potions: Math.floor(num(s.potions) || 0), phoenix: Math.floor(num(s.phoenix) || 0), dice: Math.floor(num(s.dice) || 0),
    gold: Math.floor(num(s.gold) || 0),
    mxHp: Math.min(maxHp - 1, Math.floor(num(s.mxHp) || 0)),   // Lebensbonus der Meisterschaft im gesicherten Lebensmaximum
  }, s.bal);
}

// höchste freigeschaltete NG+-Stufe (0 = noch keine)
function ngUnlocked() {
  for (let n = NG_MAX; n >= 1; n--) if (loadNgStart(n)) return n;
  return 0;
}

// gespeicherten Stand auf den frisch zurückgesetzten Barbaren legen
function applyNgStart(s) {
  const p = g.player;
  // Barbaren-Segen und Barbarenwaren gelten nur für ihren Barbaren: startet ein anderer die Stufe, fallen sie weg
  // (Segen wirken über die Stapel, Waren haben ihre Werte in mods addiert – die werden zurückgerechnet)
  const hero = heroId(p.hero), base = newMods();
  for (const id of Object.keys(s.mods.stacks)) if (BOONS[id] && BOONS[id].hero && BOONS[id].hero !== hero) delete s.mods.stacks[id];
  for (const id of Object.keys(s.gear)) {
    const it = SHOP_ITEMS[id];
    if (!it || !it.hero || it.hero === hero) continue;
    const probe = { mods: newMods(), buffs: {}, maxHp: 0, hp: 0 };
    it.apply(g, probe);
    for (const k of Object.keys(base)) {
      if (typeof base[k] === 'number' && probe.mods[k] !== base[k]) s.mods[k] -= (probe.mods[k] - base[k]) * s.gear[id];
    }
    delete s.gear[id];
  }
  // Lebensbonus der Meisterschaft: der gesicherte (mxHp) fällt weg, der heutige kommt dazu
  p.mods = s.mods; p.maxHp = Math.max(1, s.maxHp - s.mxHp + p.mx.hp); p.gear = s.gear;
  p.potions = Math.min(potionMax(p), s.potions); p.phoenix = Math.min(p.mods.phoenixMax, s.phoenix); p.dice = Math.min(DICE_MAX, s.dice);
  if (p.mods.stacks.undying) p.mods.undying = true;
  p.hp = p.maxHp; p.hpLag = p.maxHp;
  g.gold = s.gold;
}

// Beginn einer NG+-Stufe: Banner, dann vor der ersten Welle der Händler mit seinen Höllenwaren, das Tor führt in die Ruinen
function enterNgStage() {
  Stats.max('ng', g.ng);
  rollDream();
  g.mosaicT = Render.MOSAIC_DUR;
  Render.prepare('ruins');
  const ng = g.ng;
  pushBanner(() => ({ title: tr('ng.title', { n: fmtInt(ng), diff: tr('diff.' + ng).toLocaleUpperCase(Lang.locale) }), sub: tr('ng.sub.' + ng) }), { dur: 3.2, boss: true, sfx: 'omen' });
  g.wave = 0;
  g.stage = 'after';
  g.queue = [];
  summonMerchant(true);
}

// tier = gewählte Startstufe (0 = Normal); nur mit gespeichertem Stand, sonst Normal
function resetRun(tier = 0) {
  g.player.reset();
  clearRunWorld();
  g.score = 0; g.bestMult = 1; g.kills = 0; g.perfectBlocks = 0;
  g.newRecord = false;
  g.hintT = 8;
  g.runBosses = [];
  g.practice = START_WAVE > 1 || START_GOLD > 0 || !!START_EVENT || !!START_BOSS || START_NG > 0 || START_CREDITS > 0
    || START_AI >= 0 || START_ASHEN > 0 || !!START_REALMS || !!START_PORTALS || START_LIE >= 0 || !!START_VISITED || START_DEPTH > 0 || !!START_SOULS || START_SHADOW > 0 || START_CAPTAIN > 0 || START_TRIBUNAL > 0 || START_TAINT > 0 || START_MIGHT >= 0 || !!START_HAUNT
    || !!START_FORMATION || !!START_THEME || !!START_AFFIX || !!START_INCIDENT || !!START_PROP || START_MASTERY > 0 || START_VOW > 0 || START_ENDLESS > 0 || Dev.used();     // Developer-Modus mit aktivem Cheat (js/dev.js)
  // ?endless=1 / ?circle=: nur der erste Lauf des Seitenaufrufs ist ein Abstieg – danach gilt die Wahl im Hauptmenü
  if (START_ENDLESS && !g.urlEndlessDone) { g.mode = 'endless'; g.urlEndlessDone = true; }
  g.circle = isEndless() ? START_CIRCLE || 1 : 1; g.circlePending = false; g.circleGate = false;
  const legacy = !g.practice && tier > 0 && !isEndless() ? loadNgStart(tier) : null;
  g.ng = isEndless() ? Math.min(NG_MAX, g.circle - 1) : legacy ? tier : START_NG; g.clears = isEndless() ? 0 : g.ng; g.ending = null;
  // Portale: „Neues zuerst“ gilt für den ganzen Lauf – auch ein Start aus dem NG+-Erbe beginnt ohne Besuche
  g.visited = {}; g.visitSeq = 0;
  for (const id of START_VISITED || []) g.visited[id] = ++g.visitSeq;
  rollDream();
  // Stufe Normal: ein Heiltrank für den Weg
  g.player.potions = Math.min(potionMax(g.player), runTier().potions);
  g.runId = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  g.runName = null; g.runTime = 0;
  g.forceEvent = START_EVENT;
  g.gold = START_GOLD;
  g.gaveUp = false; g.lastFoe = null;
  Stats.runStart();     // Testläufe zählen nicht
  Deeds.runStart();     // Ruhmestaten: Laufzustand und Plaketten
  masteryFreeze();      // Grad, Narben und Startvorteile dieses Laufs
  setState('PLAYING');
  if (legacy) {
    applyNgStart(legacy);
    applyMasteryStart();
    g.hintT = 0;
    enterNgStage();
    realmXp('ruins');
    if (g.mxPerks.rite) openRite();
    return;
  }
  applyMasteryStart();
  g.player.mods.hpStart = g.player.maxHp;   // Untergrenze von Baals Zehnt (Endloser Abstieg)
  realmXp('ruins');
  // ?haunt=…: das erste Reich ist schon heimgesucht (ohne Tor)
  if (START_HAUNT) g.haunt = { realm: biomeFor(START_WAVE).id, ids: START_HAUNT.slice() };
  if (START_CREDITS) { startCredits(START_CREDITS === 2 ? 'ending' : 'normal'); return; }
  if (START_BOSS) {
    // Testlauf: direkt zum Boss des gewählten Abschnitts
    const b = BIOME[START_BOSS];
    // mittleres Reich: an den Platz aus ?depth= (sonst bleibt es, wo es steht, bzw. kommt als 2. Reich)
    if (MID_REALMS.includes(START_BOSS)) {
      const at = realmOrder().indexOf(START_BOSS);
      if (START_DEPTH || at < 0) placeRealm(START_BOSS, START_DEPTH ? START_DEPTH - 1 : 1);
    }
    g.wave = realmOrder().indexOf(START_BOSS) * 5 + 5;
    g.biome = g.nextBiome = b.id;
    Render.prepare(b.id);
    startBoss();
    return;
  }
  if (g.mxPerks.rite) { openRite(); return; }   // Erste Weihe: erst die Segenswahl, dann Welle 1
  startWave(START_WAVE, 2.6);
}

/* ---------- Meisterschaft (js/mastery.js) ----------
   Der Grad wird zu Laufbeginn eingefroren; Narben aus diesem Lauf gelten ab dem nächsten.
   EP sammeln sich in g.xpRun (mit dem Faktor der Stufe) und werden am Laufende abgerechnet. */
function masteryFreeze(rank) {
  const p = g.player;
  g.mxLv = rank || Mastery.rank(p.hero);
  p.mx = Mastery.scars(p.hero, g.mxLv);
  g.mxPerks = Mastery.perks(g.mxLv);
  p.maxHp = PLAYER.maxHp + p.mx.hp; p.hp = p.hpLag = p.maxHp;
  g.xpRun = 0; g.xpLog = {}; g.xpRealms = []; g.mxResult = null;
  masteryLiveSync();
}

// Live-Stand ohne Meldung übernehmen (Laufbeginn, Runenstein, nach der Abrechnung)
function masteryLiveSync() {
  const l = Mastery.live(g.player.hero, g.runId, g.xpRun);
  g.mxLive = Math.max(g.mxLv, l.rank); g.mxStarsLive = l.stars; g.mxUp = null;
  g.mxXpShown = l.xp; g.mxXpFlash = 0;
}

// im Lauf: neuer Grad oder Ruhmesstern → kleine Meldung im HUD, Klang, Fließtext über dem Barbaren.
// Die Narben bleiben eingefroren (g.mxLv) und gelten erst ab dem nächsten Lauf.
const MX_UP_DUR = 4.5;
function masteryLiveTick(dt) {
  if (g.mxUp) { g.mxUp.t -= dt; if (g.mxUp.t <= 0) g.mxUp = null; }
  g.mxXpFlash = Math.max(0, g.mxXpFlash - dt);
  if (g.practice) return;
  const p = g.player, l = Mastery.live(p.hero, g.runId, g.xpRun);
  if (l.xp > g.mxXpShown) g.mxXpFlash = 0.5;
  g.mxXpShown = l.xp;
  if (l.rank > g.mxLive) {
    const unlocks = Mastery.unlocksBetween(p.hero, g.mxLive, l.rank);
    const marked = g.mxLive < MASTERY.maxRank && l.rank >= MASTERY.maxRank;
    g.mxLive = l.rank; g.mxStarsLive = l.stars;
    g.mxUp = { rank: l.rank, star: false, marked, unlocks, t: MX_UP_DUR };
    if (marked) Sfx.marked(); else Sfx.rankUp(unlocks.some((u) => u.kind !== 'base'));
    Deeds.on('rank', l.rank);   // Ruhmestaten: Halber Weg, Erstmals gezeichnet
    fxText(g, p.x, p.y - 130, tr('hud.rankUpFx', { n: fmtInt(l.rank) }), '#ffd34a', 18, 1.4);
  } else if (l.stars > g.mxStarsLive) {
    g.mxStarsLive = l.stars;
    g.mxUp = { rank: l.rank, star: true, marked: false, unlocks: [], t: MX_UP_DUR };
    Sfx.rankUp(false);
    fxText(g, p.x, p.y - 130, tr('hud.starUpFx'), '#ffd34a', 18, 1.4);
  }
}

// Startvorteile: Tränke, Gold, Würfel und Phönixfeder kommen zum Start (auch zum NG+-Erbe) hinzu, gedeckelt
function applyMasteryStart() {
  const p = g.player, k = g.mxPerks;
  p.potions = Math.min(potionMax(p), p.potions + k.potions);
  p.dice = Math.min(DICE_MAX, p.dice + k.dice);
  p.phoenix = Math.min(p.mods.phoenixMax, p.phoenix + k.phoenix);
  g.gold += k.gold;
}

// Erste Weihe (Grad 40, selten ab Grad 100): eine Segenswahl vor dem Kampf. Beim Start aus dem NG+-Erbe steht
// das Tor schon (dort läuft g.boonT nicht ab) – dann öffnet die Wahl sofort.
function openRite() {
  const rare = g.mxPerks.rite >= 2;
  g.boonRare = rare;
  g.boonChoices = Boons.roll(g.player, rare);
  g.boonSel = 0;
  g.boonFrom = 'RITE';
  if (g.stage === 'after') { openBoon(); return; }
  g.wave = START_WAVE;   // das HUD nennt schon die erste Welle (bei 0 hieße es „Der Händler“)
  g.boonT = 0.9;
}

// EP gutschreiben (nur echte Läufe); kind = Zeile der Abrechnung (waves, bosses, realms, victory, kills)
function gainXp(kind, n) {
  if (g.practice || !(n > 0)) return;
  const k = n * xpTier();
  g.xpRun += k;
  g.xpLog[kind] = (g.xpLog[kind] || 0) + k;
}

// Faktor der Stufe auf die EP: Blutarena ×1 / ×1,5 / ×2, Endloser Abstieg Kreisfaktor
// (I ×1 · II ×1,5 · III ×2 · danach +0,25 je Kreis, höchstens ×4)
function xpTier() {
  const T = MASTERY.tier;
  if (!isEndless()) return T[clamp(g.ng, 0, T.length - 1)];
  const c = g.circle;
  return c <= T.length ? T[c - 1] : Math.min(ENDLESS.xp.max, T[T.length - 1] + ENDLESS.xp.step * (c - T.length));
}

// ein Reich zum ersten Mal mit diesem Barbaren betreten
function realmXp(id) {
  if (g.practice || Mastery.hasRealm(g.player.hero, id) || g.xpRealms.includes(id)) return;
  g.xpRealms.push(id);
  gainXp('realms', MASTERY.xp.realm);
  bark(BARK_HOME[heroId(g.player.hero)] === id ? 'home' : 'realm');   // derselbe Merker: einmal je Reich und Barbar
}

/* ---------- Barks der Barbaren (seit v0.9.3) ----------
   Ein kurzer Satz des gespielten Barbaren über der Figur, nur zu vier Anlässen: Herr gefallen (boss), ein Reich zum
   ersten Mal mit diesem Barbaren (realm), dem Tod entronnen (revive), Kreistor durchschritten (circle).
   Texte bark.<held>.<anlass> (je drei, reihum über rotaNext). Gemerkt wird { key, i }, damit der Sprachwechsel stimmt.
   Ein Bark wartet, bis kein Banner mehr steht und kein Herr in der Arena ist; wer zu lange wartet, verfällt.
   Im Bosskampf selbst fällt keiner: „revive“ entfällt dort ganz. Ein neuer Bark ersetzt einen wartenden. */
const BARK = { dur: 2.8, fade: 0.3, delay: 0.5, stale: 12 };
const BARK_HOME = { sword: 'ruins', axe: 'field', staff: 'swamp', claw: 'cave' };   // das gefallene Reich des Barbaren (lore.hero.*): dort „home“ statt „realm“
function bark(kind) {
  if (kind === 'revive' && g.boss) return;
  const key = 'bark.' + heroId(g.player.hero) + '.' + kind;
  g.bark = { key, i: rotaNext(key, tr(key).length), t: -BARK.delay, wait: 0 };
}
function updateBark(dt) {
  const b = g.bark;
  if (!b || g.state !== 'PLAYING') return;   // Segenswahl, Händler, Pause: der Bark wartet
  if (g.player.dead) { g.bark = null; return; }
  if (b.t <= 0 && (g.banners.length || g.boss)) {   // noch nicht dran
    b.wait += dt;
    if (b.wait > BARK.stale) g.bark = null;
    return;
  }
  b.t += dt;
  if (b.t >= BARK.dur) g.bark = null;
}

// Anzeige am Laufende: der Grad-Balken füllt sich nach delay s über dur s; Klang bei jedem Aufstieg
const MX_FILL = { delay: 0.7, dur: 1.8 };
function mxShownXp(r) {
  if (r.filled) return r.xpTo;   // einmal gefüllt, bleibt er voll (zurück aus der Ruhmeshalle)
  const k = clamp((g.stateT - MX_FILL.delay) / MX_FILL.dur, 0, 1);
  if (k >= 1) r.filled = true;
  return r.xpFrom + (r.xpTo - r.xpFrom) * (1 - (1 - k) * (1 - k));
}
function masteryTick() {
  const r = g.mxResult;
  if (!r || r.gain <= 0 || (g.state !== 'GAME_OVER' && g.state !== 'VICTORY')) return;
  const rank = Mastery.rankOf(mxShownXp(r));
  if (rank <= g.mxShowT) return;
  const big = Mastery.unlockAt(r.hero, rank).some((u) => u.kind !== 'base');
  g.mxShowT = rank;
  if (rank >= MASTERY.maxRank && r.marked) Sfx.marked(); else Sfx.rankUp(big);
}

// Abrechnung am Laufende (Tod, Aufgeben, Sieg, Speichern & Beenden): nur der Zuwachs seit der letzten zählt
// (g.mxShowT = zuletzt angezeigter Grad der Abrechnung)
function masteryCredit() {
  if (g.practice) { g.mxResult = null; return null; }
  g.mxResult = Mastery.credit({ hero: g.player.hero, runId: g.runId, xp: g.xpRun, realms: g.xpRealms, log: g.xpLog });
  g.mxShowT = g.mxResult.from;
  Deeds.check();       // Ruhmestaten der Meisterschaft (Grad 50 / 100)
  masteryLiveSync();   // was die Abrechnung zeigt, meldet das HUD nicht noch einmal (New Game+ läuft weiter)
  return g.mxResult;
}

// New Game+: der Lauf geht weiter – Segen, Gold, Ausrüstung und Punkte bleiben, die Welt wird härter
function startNewGamePlus() {
  g.ng = Math.min(NG_MAX, g.ng + 1);
  Deeds.on('ngPlus');  // Geizkragen, Asket und verdorbene Segen gelten je Durchlauf
  g.player.carryOver();
  saveNgStart(g.ng);   // diese Stufe ist ab jetzt als Startpunkt freigeschaltet
  clearRunWorld();
  g.ending = null;
  g.hintT = 0;
  g.newRank = -1;
  openStory(g.ng >= NG_MAX ? 'dream' : 'ash');   // Storybild der Stufe, danach beginNgStage
}

// nach dem Storybild: die Stufe beginnt mit dem Händler
function beginNgStage() {
  setState('PLAYING');
  enterNgStage();
  setRunestone();      // nach Baal: Runenstein zum Beginn des New Game+
}

// Test-Hilfen (zählen nicht für Rekorde): index.html?wave=16 beginnt in Welle 16,
// ?gold=500 mit 500 Gold, ?event=fog erzwingt ein Wellen-Ereignis in der ersten Welle
// (?event=bloodmoon,fog ein Doppeltes Omen aus OMEN_PAIRS), ?formation=ambush bzw. ?theme=pack
// legen Formation bzw. Wellenthema jeder Welle fest (FORMATIONS, THEMES in js/waves.js), ?affix=swift die Affixe jedes Champions,
// ?boss=swamp beginnt beim Boss eines Abschnitts (ruins, forest, swamp, cave, hell),
// ?ng=1 / ?ng=2 spielt in New Game+, ?ai=0…2 nimmt die Gegner-KI einer anderen Stufe,
// ?credits=1 zeigt den Abspann (2 = Wahl des wahren Endes), ?event=wager öffnet Baals Wette, ?incident=… siehe unten
const urlInt = (name, lo, hi, def) => {
  const n = parseInt(new URLSearchParams(location.search).get(name), 10);
  return Number.isFinite(n) ? clamp(n, lo, hi) : def;
};
const START_WAVE = urlInt('wave', 1, LAST_WAVE, 1);
const START_GOLD = urlInt('gold', 0, 99999, 0);
const START_EVENT = (() => {
  const v = new URLSearchParams(location.search).get('event');
  if (!v) return null;
  const [a, b] = v.split(',');
  if (!WAVE_EVENTS[a]) return null;
  return b && omenPair(a, b) ? [a, b] : [a];
})();
const urlPick = (name, list) => {
  const v = new URLSearchParams(location.search).get(name);
  return v && list.includes(v) ? v : null;
};
// ?vow=1: nach jeder freien Welle die Bluteid-Tafel (js/vows.js)
const START_VOW = urlInt('vow', 0, 1, 0);
const START_FORMATION = urlPick('formation', FORMATIONS);
// ?incident=cavein: dieser Zwischenfall in jeder Welle (INCIDENTS in js/incidents.js)
const START_INCIDENT = urlPick('incident', INCIDENT_IDS);
const START_THEME = urlPick('theme', THEMES);
// ?affix=vampiric bzw. ?affix=vampiric,swift: jeder Champion trägt genau diese Affixe (AFFIXES in js/affixes.js, ohne Ausschlüsse)
const START_AFFIX = (() => {
  const v = new URLSearchParams(location.search).get('affix');
  const list = v ? [...new Set(v.split(','))].filter((id) => AFFIX_IDS.includes(id)) : [];
  return list.length ? list : null;
})();
const START_BOSS = (() => {
  const id = new URLSearchParams(location.search).get('boss');
  return id && BOSS_IDS.includes(id) ? id : null;
})();
const START_NG = urlInt('ng', 0, NG_MAX, 0);
// Endloser Abstieg: ?endless=1 spielt den Abstieg, ?circle=4 beginnt in diesem Kreis (mit ?wave= die Welle im Kreis)
const START_CIRCLE = urlInt('circle', 1, 99, 0);
const START_ENDLESS = urlInt('endless', 0, 1, 0) || (START_CIRCLE > 0 ? 1 : 0);
// ?mastery=40: jeder Barbar auf diesem Grad (1–100), nur für diesen Besuch; zählt als Testlauf, speichert nichts
const START_MASTERY = urlInt('mastery', 1, MASTERY.maxRank, 0);
if (START_MASTERY) Mastery.setTest(START_MASTERY);
const START_CREDITS = urlInt('credits', 0, 2, 0);
// ?ai=2: Gegner-KI einer Stufe unabhängig von der Stufe selbst (zum Abstimmen)
const START_AI = urlInt('ai', 0, NG_MAX, -1);
// ?ashen=1: jeder gewöhnliche Gegner hinterlässt ein Aschehäufchen (wirkt nur in Hart, z. B. ?ng=1&ashen=1)
const START_ASHEN = urlInt('ashen', 0, 1, 0);
// ?shadow=1: der Schattenbarbar schon in der ersten Welle (in jeder Stufe), danach je Reich wie im Albtraum
const START_SHADOW = urlInt('shadow', 0, 1, 0);
// ?captain=1: ein Champion-Hauptmann mit Leibwache schon in der ersten Welle (jede Stufe; js/captains.js)
const START_CAPTAIN = urlInt('captain', 0, 1, 0);
// ?tribunal=1: das Schattentribunal in der ersten Welle (jede Stufe; Stärke nach der Stufe, js/shadow.js)
const START_TRIBUNAL = urlInt('tribunal', 0, 1, 0);
// ?taint=1: in jeder gewöhnlichen Segenswahl eine verdorbene Karte (in jeder Stufe)
const START_TAINT = urlInt('taint', 0, 1, 0);
// ?might=120: das Blutmaß P steht fest auf diesem Wert (js/might.js), unabhängig von Segen, Waren und Leben
const START_MIGHT = urlInt('might', 0, 9999, -1);
// ?haunt=ashfall bzw. ?haunt=ashfall,ironskin: jedes Tor trägt genau diese Heimsuchungen, das erste Reich ebenso
// (jede Stufe, ohne Ausschlüsse; HAUNTS in js/hauntings.js)
const START_HAUNT = (() => {
  const v = new URLSearchParams(location.search).get('haunt');
  const list = v ? [...new Set(v.split(','))].filter((id) => HAUNT_IDS.includes(id)) : [];
  return list.length ? list : null;
})();
// Portale: ?realms=cave,forest,swamp legt die mittleren drei Reiche fest (jede Stufe, je Wahl nur ein Tor),
// ?portals=swamp,cave erzwingt das Angebot, ?lie=1 / ?lie=0 Trugportal an / aus (jede Stufe),
// ?visited=forest gilt als schon besucht („Neues zuerst“), ?depth=4 setzt den Boss aus ?boss= an diese Stelle (Tiefenfaktor)
// Baals Traum (nur Albtraum): ?soul=ghoul:drowned,brute:demon die fremden Seelen (Typ:Spender, gleiche Kampfrolle)
const urlRealms = (name) => {
  const v = new URLSearchParams(location.search).get(name);
  const list = v ? [...new Set(v.split(','))].filter((id) => MID_REALMS.includes(id)) : [];
  return list.length ? list : null;
};
const START_PORTALS = urlRealms('portals');
const START_VISITED = urlRealms('visited');
const START_LIE = urlInt('lie', 0, 1, -1);
const START_DEPTH = urlInt('depth', 2, 4, 0);
const START_REALMS = (() => {
  const v = new URLSearchParams(location.search).get('realms');
  if (!v) return null;
  const list = [REALM_IDS[0], ...v.split(','), REALM_IDS[REALM_IDS.length - 1]];
  return validRealms(list) ? list : null;
})();
const START_SOULS = (() => {
  const v = new URLSearchParams(location.search).get('soul');
  if (!v) return null;
  const out = {};
  for (const pair of v.split(',')) {
    const [type, donor] = pair.split(':');
    if (ENEMY_TYPES[type] && ENEMY_TYPES[donor] && ENEMY_TYPES[type].role === ENEMY_TYPES[donor].role) out[type] = donor;
  }
  return Object.keys(out).length ? out : null;
})();

// Beginn eines Durchgangs (Lauf bzw. NG+-Stufe): vorläufige Reichsfolge (die Portale wählen den Pfad),
// in Baals Traum (Albtraum) dazu die fremden Seelen
function rollDream() {
  g.soulSeen = {};
  g.shadowDone = {};
  g.captainDone = {};      // Hauptleute je Reich (js/captains.js)
  g.tribunalDone = false; g.tribunalAt = 0;   // Schattentribunal: einmal je Durchgang (js/shadow.js)
  g.haunt = null; g.warpathDone = {};         // Heimsuchungen (js/hauntings.js)
  g.realmOrder = (START_REALMS || RUN_ORDER).slice();
  g.offer = null; g.lied = false;
  g.soulSwap = runTier().dream ? Object.assign(rollSouls(), START_SOULS || {}) : null;
}
// Gegner-KI der laufenden Stufe (AI_TIERS in js/config.js)
const tierAI = () => (START_AI >= 0 ? aiOf(START_AI) : runAi());

function startWave(n, intro) {
  g.wave = n;
  g.stage = 'wave';
  const forced = g.forceEvent;
  g.forceEvent = null;
  g.event = forced ? forced[0] || null : pickEvent(n, g);
  g.event2 = forced ? forced[1] || null : null;
  // Budget großer Überraschungen (NG_PLUS[n].waves.surprises): Ereignis und Schattenbarbar je 1, Doppeltes Omen 2.
  // Der Schatten hat Vorrang; ein Doppeltes Omen gibt es nur in Wellen ohne ihn.
  const W = runTier().waves;
  // letzte Gelegenheit des Schattens im Reich: ein Ereignis, das ihn ausschlösse, geht zurück in den Beutel
  if (!forced && g.event && SHADOW_NO_EVENT[g.event] && shadowLast(n)) { g.eventBag.push(g.event); g.event = null; }
  // ebenso dem Hauptmann (js/captains.js): ein Duell in seiner letzten Gelegenheit geht zurück in den Beutel
  if (!forced && g.event === 'duel' && captainLast(n)) { g.eventBag.push(g.event); g.event = null; }
  // Bluteid (js/vows.js): kein Duell, Horde und Fürsten blieben dort ohne Wirkung
  if (!forced && g.event === 'duel' && g.vow) { g.eventBag.push(g.event); g.event = null; }
  let shadow = shadowDue(n);
  // Traum-Regel: nach Baals Wette (erzwungener Neustart der Welle) wartet der Schatten im Höllengemäuer auf eine Welle
  // ohne Wette, solange das Tribunal noch aussteht – dort ist es ihm sicher (tribunalDue)
  if (forced && shadow && runTier().shadow && tribunalOn() && !g.tribunalDone && biomeFor(n).id === 'hell') shadow = false;
  // Schattentribunal (js/shadow.js): eigene Welle ohne andere Ereignisse – Asche-Regel nach Plan, Traum-Regel statt
  // des gewöhnlichen Schattens (belastet das Budget wie er)
  tribunalPlan(n);
  if (!forced && tribunalDue(n, shadow)) {
    if (g.event) g.eventBag.push(g.event);
    g.event = 'tribunal'; g.event2 = null;
  }
  const tribunal = g.event === 'tribunal';
  if (tribunal) {
    if (shadow) g.shadowDone[biomeFor(n).id] = true;
    shadow = false;
    g.tribunalDone = true;
  }
  if (!forced && g.event && !tribunal) {
    if (shadow && W.surprises < 2) { g.eventBag.push(g.event); g.event = null; }
    else if (!shadow && W.surprises >= 2) g.event2 = pickOmen2(n, g, g.event);
  }
  // Kriegszug (Heimsuchung, js/hauntings.js): einmal je Reich sicher die Leibgarde – und nur einmal
  if (!forced && hauntOn('warpath')) {
    const bid = biomeFor(n).id;
    if (warpathDue(n, shadow, tribunal)) {
      if (g.event && g.event !== 'warband') g.eventBag.push(g.event);
      g.event = 'warband'; g.event2 = null;
    } else if ((g.warpathDone[bid] || captainLast(n)) && eventIds(g).includes('warband')) {   // keine zweite, nie statt des festen Hauptmanns
      g.eventBag.push('warband');
      if (g.event === 'warband') { g.event = g.event2 || null; g.event2 = null; } else g.event2 = null;
    }
    if (eventIds(g).includes('warband')) g.warpathDone[bid] = true;
  }
  // Baals Wette: erst die Omen-Wahl (js/incidents.js), danach beginnt die Welle mit oder ohne Ereignis
  if (g.event === 'wager' && !g.wagerChosen) { openWager(n, intro); return; }
  if (g.event) {
    g.eventWave = n;
    const bid = biomeFor(n).id;
    g.eventCount[bid] = (g.eventCount[bid] || 0) + 1;
  }
  const ev = waveEvent(g);
  // Heimsuchungen (js/hauntings.js) nur in den Wellen, nicht im Bosskampf
  // Blutmaß (js/might.js): Leben und Schaden wachsen mit der Stärke des Barbaren (Sondergegner nur zur Hälfte)
  // Bluteid (js/vows.js): Leben, Schaden, Tempo und Angriffs-Token der Welle
  g.diff = Might.wave(vowDiff(hauntDiff(ev && ev.diff ? ev.diff(waveDifficulty(n, runTier())) : waveDifficulty(n, runTier()))), Might.measure('wave'));
  // Mischung und Formation (js/waves.js): still gewürfelt, ohne Banner
  g.theme = START_THEME && n >= THEME.from && !(ev && (ev.roles || ev.duel)) ? START_THEME : pickTheme(n, ev);
  g.queue = buildWave(n, ev, runTier(), g.theme);
  const fid = START_FORMATION && !(ev && ev.duel) ? START_FORMATION : pickFormation(n, ev, runTier());
  g.form = { id: fid, n: 0, burst: 0, side: Math.random() < 0.5 ? -1 : 1, half: Math.ceil(g.queue.length / 2) };
  // Baals Traum: der Schattenbarbar tritt mitten in der Welle durch ein Portal (js/shadow.js)
  if (shadow) {
    g.shadowDone[biomeFor(n).id] = true;
    g.queue.splice(Math.floor(g.queue.length / 2), 0, { type: 'shadow', shadow: true });
  }
  // Champion-Hauptmann mit Leibwache bzw. Leibgarde (js/captains.js) – zählt nicht zum Überraschungsbudget
  g.captain = null;
  captainQueue(g, n, shadow || tribunal);
  g.tribunal = tribunal ? { hurt: false, since: 0, n: 0 } : null;
  // Zwischenfall (js/incidents.js): nur mit freiem Budget; mit dem Schattenbarbaren gilt im Albtraum ein größeres
  const used = eventIds(g).length + (shadow ? 1 : 0);
  const inc = pickIncident(n, g, (shadow ? W.shadowSurprises || W.surprises : W.surprises) - used);
  g.incident = inc ? { id: inc, at: rand(INCIDENT.at[0], INCIDENT.at[1]), total: g.queue.length, done: false } : null;
  g.altar = null;
  // Arena-Objekte (js/arena.js): je Welle neu gewürfelt, ihre Namen stehen kurz über ihnen
  g.props = rollProps(n, g);
  g.propLabelT = PROP.label;
  g.quakeT = QUAKE.every; g.quakePrev = undefined; g.quakeWarned = false; g.quakeCued = false;
  hauntWaveStart(g);    // Aschenregen: Takt von vorn
  g.bountyCaught = false;
  g.waveDamaged = false;
  g.rallyT = 0;
  Deeds.on('waveStart');
  g.player.aegis = boonN(g.player, 'aegis');   // Blutschild (Blutsegen): lädt sich je Welle neu
  g.player.secondWind = false;                 // Zweiter Atem (Bund-Segen): einmal je Welle
  g.pincer = null; g.pincerT = PINCER.first;   // Zangenschlag (Hart): nicht gleich zu Beginn
  g.jostleCd = { '-1': 0, '1': 0 };            // Gedränge: beide Seiten frei
  g.ashes = [];         // Überreste der vorigen Welle verwehen
  g.spawnT = 0.2;
  // neuer Abschnitt: eigenes Banner; die Kulisse wechselt, sobald es erscheint (siehe updateFx)
  const b = biomeFor(n);
  if (b.id !== g.nextBiome) {
    g.nextBiome = b.id;
    // in Baals Traum: „Traum vom …“, in der Aschenacht (Hart): „… in Asche“; nach einem Trugportal verrät der Untertitel die Täuschung
    const look = runTier().look;
    const lied = g.lied;
    pushBanner(() => ({ title: tr('biome.' + b.id + (look >= 2 ? '.dream' : look === 1 ? '.ash' : '')), sub: tr(lied ? 'gate.lied' : 'biome.' + b.id + '.sub') }), { dur: 3, biome: b.id });
    g.lied = false;
    intro += 2.6;
    Render.prepare(b.id);
    // Heimsuchung des Reichs: eigenes Banner (eine: Name und Regel; zwei: beide Namen)
    const hs = hauntIds().slice();
    if (hs.length) {
      pushBanner(() => (hs.length === 1
        ? { title: tr('haunt.' + hs[0] + '.name').toLocaleUpperCase(Lang.locale), sub: hauntDesc(hs[0]) }
        : { title: tr('haunt.bannerMany'), sub: hs.map((id) => tr('haunt.' + id + '.name')).join(' · ') }), { dur: 2.8, haunt: hs[0], sfx: 'omen' });
      intro += 2.6;
    }
  }
  g.waveIntroT = intro;
  blowWarhorn();
  const aw = absWave(n), hint = waveHintFn(n);   // der Spruch ist einmal gewählt (Rotation) und folgt nur der Sprache
  pushBanner(() => ({ title: tr('wave.title', { n: fmtInt(aw) }), sub: hint() }), { dur: 2.6, elite: n % 5 === 0 });
  Sfx.waveStart();
  // Wellen-Ereignis: eigenes Banner direkt danach, mit Gong (Doppeltes Omen: zwei Banner)
  for (const id of eventIds(g)) {
    // Nebel auf dem Krähenfriedhof: Grabnebel (gleiche Regeln)
    const key = id === 'fog' && biomeFor(n).id === 'graveyard' ? 'event.gravefog' : 'event.' + id;
    pushBanner(() => ({ title: tr(key), sub: tr(key + '.sub') }), { dur: 2.6, event: id, sfx: 'omen' });
    g.waveIntroT += 2.4;
  }
}

// Kriegshorn (Abschnitts-Vorrat vom Händler): jede Welle und jeder Boss beginnt mit voller Wut
// Beginn jeder Welle und jedes Bosses: Kriegshorn (volle Wut) bzw. Schlachtgesang (etwas Wut);
// das Knochenamulett wehrt wieder einen Treffer ab
function blowWarhorn() {
  const p = g.player;
  p.charmUsed = false;
  if (p.dead || p.energy >= ENERGY.max) return;
  if (p.buffs.warhorn) {
    p.energy = ENERGY.max;
    fxText(g, p.x, p.y - 128, tr('fx.warhorn'), '#ffb35a', 15, 1.2);
  } else if (p.mods.warsong > 0) {
    p.energy = Math.min(ENERGY.max, p.energy + p.mods.warsong);
    fxText(g, p.x, p.y - 128, tr('fx.warsong'), '#ffcf6a', 14, 1.0);
  }
}

// Abschnitt wechseln: Mosaik-Übergang, neue Kulisse, nächste im Hintergrund vorbereiten
function enterBiome(id) {
  g.biome = id;
  realmXp(id);   // Meisterschaft: Reich zum ersten Mal mit diesem Barbaren
  if (MID_REALMS.includes(id)) { g.visited[id] = ++g.visitSeq; Stats.realm(id); }   // Portale: „Neues zuerst“; Buch der Gefallenen
  else if (id === REALM_IDS[REALM_IDS.length - 1]) Stats.path(realmOrder().slice(1, 4));   // Höllengemäuer: der Pfad des Durchgangs steht
  g.emitT = [];
  g.mosaicT = Render.MOSAIC_DUR;
  const order = realmOrder(), i = order.indexOf(id);   // nächstes Reich vorbereiten (vorläufig – die Portale können tauschen)
  if (order[i + 1]) setTimeout(() => Render.prepare(order[i + 1]), 1500);
}

function waveCleared() {
  const p = g.player;
  const flawless = !g.waveDamaged;
  if (flawless) addScore(g, 500);
  Stats.add('wavesCleared');
  gainXp('waves', MASTERY.xp.wave);
  if (flawless) Stats.add('flawless');
  Deeds.on('waveCleared', flawless);   // vor dem Räumen von g.event
  tribunalCleared(g);                  // Schattentribunal: Zähler, Ruhmestaten, seltene Segenswahl (js/shadow.js)
  // nach einer Ereignis-Welle heilt Baal zusätzlich, in der Stufe Normal ebenso (eine gemeinsame Heilzahl)
  // Flüche (Albtraumsegen): Blutdürre halbiert die Heilung, Dunkle Omen streichen die Zusatzheilung
  // Mondlose Nacht (Heimsuchung): keine Heilung nach der Welle
  // Bluteid „Durst“ (js/vows.js): healPlayer sperrt auch diese Heilung
  if (!hauntOn('moonless')) healPlayer(g, p.maxHp * (p.mods.waveHeal + runTier().heal + (g.event && !cursed('omens') ? EVENT_HEAL : 0)) * curseV('drought'), 16, 1.2);
  const cw = absWave();
  pushBanner(() => ({ title: tr('wave.cleared', { n: fmtInt(cw) }), sub: flawless ? tr('wave.flawless') : tr('wave.rest') }), { dur: 1.4, clear: true });
  Sfx.waveClear();
  if (!cursed('gold') && !hasEvent(g, 'goldrush')) gatherCoins(g);   // Verfluchtes Gold, Goldrausch: Liegengebliebenes verglüht
  if (g.incident && g.incident.done) Stats.add('incidents');   // Zwischenfall überstanden
  g.incident = null; g.altar = null;
  clearProps(g);                 // Arena-Objekte versinken in Staub
  // Gefahrenzonen verlöschen, Gift, Brand und Netz lassen nach
  for (const h of g.hazards) fxBurst(g, h.x, GROUND_Y - 6, { n: 6, jx: 16, colors: ['#3a3040', '#5a5060'], angle: -Math.PI / 2, spread: 1, speed: [20, 60], life: [0.3, 0.6], grav: -20, ground: false });
  g.hazards = [];
  p.dot = null; p.blight = null; p.frost = null; p.blindT = 0; p.slowT = 0; p.chill = null;
  g.timeRift = 0;
  // Wellen-Ereignis überstanden: Belohnung je Ereignis (Kopfgeld nur, wenn das Ziel erlegt wurde)
  const tx = clamp(p.x, g.cam.x + 320, g.cam.x + VIEW_W - 320);
  let line = 0;
  for (const id of eventIds(g)) {
    const ev = WAVE_EVENTS[id];
    Stats.event(id);   // Ereignis-Welle überstanden
    if (ev.bounty && !g.bountyCaught) continue;
    if (ev.score) addScore(g, ev.score);
    // Kopfgeld und Wette zahlen seit v0.9.7 einen Beutel Gold statt einer weiteren Segenswahl (EVENT_PURSE, js/shop.js)
    const purse = ev.bounty || ev.wager ? payPurse(g, ev.bounty ? 'bounty' : 'wager') : 0;
    if (ev.wager) Stats.add('wagersWon');
    fxText(g, tx, p.y - 150 - 20 * line++, tr('event.' + id + '.reward', { n: fmtInt(ev.score || purse || 0) }), '#d8a0ff', 16, 2.2);
  }
  vowCleared(tx, p.y - 150 - 20 * line++);   // Bluteid gehalten: Punkte (js/vows.js)
  g.event = null; g.event2 = null;
  Stats.flush();
  // nach dem Banner: Blutsegen wählen (selten gibt es sie nur nach Bossen) – gewöhnliche nur nach jeder zweiten Welle
  // und vor dem Boss (boonWave); sonst selten die Bluteid-Tafel (afterFreeWave), eine Zusatzwahl (Schatten, Tribunal) kommt vorher
  g.boonRare = false;
  if (boonWave(g.wave)) {
    g.boonChoices = Boons.roll(p, false);
    g.boonSel = 0;
    g.boonT = 1.4;
  } else if (g.bonusBoon) {
    g.boonExtra = g.bonusBoon;
    g.boonRare = g.bonusBoon === 'tribunal';
    g.bonusBoon = false;
    g.vowAfter = true;
    g.boonChoices = Boons.roll(p, g.boonRare);
    g.boonSel = 0;
    g.boonT = 1.4;
  } else g.vowT = 1.4;
}

/* ---------- Blutsegen ---------- */
function openBoon() {
  g.arrows = [];
  g.player.buffer = null;
  setState('BOON');
}

function chooseBoon(i) {
  if (g.boonChoices.curse) { chooseCurse(i); return; }   // Fluchwahl am Kreistor (Endloser Abstieg)
  const id = g.boonChoices[i];
  const tn = g.boonChoices.taint, curse = tn && tn.i === i ? tn.curse : null;
  Boons.apply(g, id);
  // verdorbene Karte (Albtraumsegen): doppelte Wirkung, dafür ein Fluch bis zum Ende des Laufs
  if (curse) { Boons.apply(g, id); Boons.curse(g, curse); Sfx.curse(); Stats.add('tainted'); Deeds.on('tainted'); }
  Stats.add('boons');
  if (BOONS[id].abyss) Stats.add('abyssBoons');
  Sfx.boon();
  const p = g.player;
  g.boonChoices = null;
  // Blutreliquie vom Händler: zurück in den Laden
  if (g.boonFrom === 'SHOP') {
    g.boonFrom = 'WAVE';
    g.toast = { text: tr('shop.boonTaken', { name: tr('boon.' + id + '.name') }), t: 2.2 };
    setState('SHOP');
    return;
  }
  // Name und Wirkung steigen über dem Barbaren auf (am Arena-Rand nach innen gerückt, damit nichts abgeschnitten wird)
  const tx = clamp(p.x, g.cam.x + 270, g.cam.x + VIEW_W - 270);
  fxText(g, tx, p.y - 150, tr('boon.' + id + '.name'), BOONS[id].rare ? '#ffd34a' : '#ffb35a', 18, 2.2);
  // ab Stufe 2 die Gesamtwirkung statt der Wirkung einer Stufe
  const rank = Boons.stack(p, id), sum = Boons.sumText(id, rank);
  fxText(g, tx, p.y - 128, sum ? (rank > 1 ? tr('boon.fxTotal', { n: fmtInt(rank), sum }) : sum) : Boons.desc(p, id), '#e8d8b8', 12, 2.2);
  if (curse) fxText(g, tx, p.y - 174, tr('curse.taken', { name: tr('curse.' + curse + '.name') }), '#c88aff', 15, 2.6);
  // Erste Weihe: danach beginnt der Lauf (Welle 1 bzw. beim NG+-Erbe der Händler, der schon wartet)
  if (g.boonFrom === 'RITE') {
    g.boonFrom = 'WAVE';
    g.boonRare = false;
    setState('PLAYING');
    if (g.stage !== 'after') startWave(START_WAVE, 2.2);
    return;
  }
  // Schatten erschlagen oder Tribunal bestanden: gleich noch eine Segenswahl
  if (g.bonusBoon) {
    // Untertitel der Segenswahl nennt Schatten oder Tribunal (Schattengabe: eine seltene Wahl)
    g.boonExtra = g.bonusBoon;
    g.boonRare = g.bonusBoon === 'tribunal';
    g.bonusBoon = false;
    g.boonChoices = Boons.roll(p, g.boonRare);
    g.boonSel = 0;
    setState('BOON');
    return;
  }
  g.boonExtra = false;
  setState('PLAYING');
  // freie Welle mit Zusatzwahl: danach selten die Bluteid-Tafel, sonst die nächste Welle (js/vows.js)
  if (g.vowAfter) { g.vowAfter = false; afterFreeWave(); return; }
  // Abschnittsende: nach der 5. Welle der Boss, nach dem Boss Händler und Tor, sonst die nächste Welle
  if (g.stage === 'after' && g.circlePending) openCursePick();      // Endloser Abstieg: nach Baal Fluchwahl, dann der nächste Kreis
  else if (g.stage === 'after') { summonMerchant(); setRunestone(); }   // Runenstein: Checkpoint nach jedem Boss
  else if (g.wave % 5 === 0) startBoss();
  else startWave(g.wave + 1, 2.2);
}

/* ---------- Bosskampf (js/bosses.js) ---------- */
function startBoss() {
  const p = g.player, id = biomeFor(g.wave).id;   // der Boss des Reichs (die Boss-IDs sind die Reichs-IDs)
  g.stage = 'boss';
  g.queue = []; g.enemies = []; g.arrows = []; g.hazards = []; g.captain = null; g.tribunal = null;
  g.event = null; g.event2 = null; g.incident = null; g.altar = null; g.props = []; g.timeRift = 0;
  g.diff = waveDifficulty(g.wave, runTier());
  Arena.set(BOSS.arena[0], BOSS.arena[1]);
  p.x = Arena.l + 200; p.vx = 0; p.kbVx = 0; p.facing = 1; p.dot = null; p.blight = null; p.frost = null; p.blindT = 0; p.slowT = 0; p.chill = null;
  p.buffer = null; p.attack = null; p.dodge = null; p.smash = null;
  g.cam.x = Arena.l;
  for (const c of g.coins) c.pull = true;
  // vor jedem Boss: Heilung um den Anteil bossHeal des fehlenden Lebens (Normal voll, ab Hart nur teilweise)
  const heal = runTier().bossHeal;
  healPlayer(g, heal >= 1 ? p.maxHp : (p.maxHp - p.hp) * heal, 18, 1.6);
  p.aegis = boonN(p, 'aegis');                  // Blutschild (Blutsegen): auch vor dem Boss frisch
  p.secondWind = false;                         // Zweiter Atem (Bund-Segen): auch vor dem Boss
  blowWarhorn();
  // Blutmaß (js/might.js): Leben und Schaden des Herrn wachsen mit der Stärke des Barbaren
  g.boss = new Boss(id, g, Might.measure('boss').f);
  Stats.bossFight(id);
  Deeds.on('bossStart', id, p.hp / p.maxHp);      // Am seidenen Faden: Leben zu Kampfbeginn
  g.bossStart = g.runTime;
  g.bossTip = 11;                                // Taktik-Hinweis über der Bossleiste
  g.mosaicT = Render.MOSAIC_DUR;
  // Teilheilung: das Banner nennt die Regel
  pushBanner(() => ({ title: tr('boss.' + id), sub: tr('boss.' + id + '.sub'), note: heal < 1 ? tr('boss.heal', { n: fmtInt(Math.round(heal * 100)) }) : null }),
    { dur: 3.2, boss: true, sfx: 'bossRoar' });
}

// Todeskampf vorbei: Belohnung, dann seltener Segen → Händler und Tor; nach Baal der Abspann
function bossCleared() {
  const b = g.boss, p = g.player;
  // Spieler starb (oder gab auf), während der Boss noch zerfiel: kein Sieg, kein Abspann
  if (g.state !== 'PLAYING' || p.dead) return;
  g.bossesSlain.push({ id: b.id, time: g.runTime - g.bossStart });
  g.runBosses.push({ id: b.id, time: g.runTime - g.bossStart, ng: g.ng });
  Stats.bossKill(b.id, g.runTime - g.bossStart);
  Deeds.on('bossSlain', b, g.runTime - g.bossStart);
  hauntCleared(g, b.id);   // Heimsuchung bis zum Herrn überstanden (js/hauntings.js)
  gainXp('bosses', MASTERY.xp.boss + MASTERY.xp.bossPos * bossPos(b.id));
  gatherCoins(g);
  p.dot = null; p.blight = null; p.frost = null; p.blindT = 0; p.slowT = 0; p.chill = null;
  if (b.id === 'hell' && isEndless()) { circleCleared(b); return; }   // Endloser Abstieg: Baal ist nicht das Ende
  if (b.id === 'hell') { startCredits(g.ng >= NG_MAX ? 'ending' : 'normal'); return; }
  g.boss = null;
  Arena.reset();
  g.stage = 'after';
  healPlayer(g, p.maxHp * (p.mods.waveHeal + runTier().heal), 16, 1.2);
  pushBanner(() => ({ title: tr('boss.slain'), sub: tr('boss.' + b.id + '.slain') }), { dur: 2.4, elite: true });
  bark('boss');
  Sfx.waveClear();
  g.boonRare = true;
  g.boonChoices = Boons.roll(p, true);
  g.boonSel = 0;
  g.boonT = 2.4;
}

/* ---------- Endloser Abstieg: Baal ist nicht das Ende ----------
   Baal zerfällt → Banner „Der Thron bleibt leer“, Kreisbonus, seltene Segenswahl → Fluchwahl (oder Baals Zehnt) →
   descend(): Händler und Tor in die Ruinen des nächsten Kreises (g.circle zählt ab hier den neuen, g.circleGate bis
   zum Tor) → passGate: Kreis-Banner, Welle 1 des Kreises (durchgehend 26, 51 …). */
function circleCleared(b) {
  const p = g.player;
  g.boss = null;
  Arena.reset();
  g.stage = 'after';
  g.circlePending = true;
  gainXp('victory', MASTERY.xp.victory);     // Meisterschaft: Baals Sturz je Kreis
  Stats.circleCleared();
  Deeds.on('circleCleared');
  const pts = addScore(g, ENDLESS.circleBonus * g.circle);
  healPlayer(g, p.maxHp * (p.mods.waveHeal + runTier().heal), 16, 1.2);
  pushBanner(() => ({ title: tr('boss.slain'), sub: tr('boss.' + b.id + '.slain') }), { dur: 2.4, elite: true });
  pushBanner(() => ({ title: tr('circle.throne'), sub: tr('circle.throneSub', { n: fmtInt(pts) }) }), { dur: 3, boss: true, sfx: 'omen' });
  bark('boss');
  Sfx.waveClear();
  g.boonRare = true;
  g.boonChoices = Boons.roll(p, true);
  g.boonSel = 0;
  g.boonT = 4.6;
}

// Fluchwahl für den nächsten Kreis: drei Flüche oder Baals Zehnt (Boons.curseRoll); ohne Wahl gleich hinab
function openCursePick() {
  const list = Boons.curseRoll(g.player);
  if (!list) { descend(); return; }
  g.boonChoices = list;
  g.boonSel = 0;
  g.boonRare = false;
  openBoon();
}

function chooseCurse(i) {
  const list = g.boonChoices, p = g.player, tx = clamp(p.x, g.cam.x + 270, g.cam.x + VIEW_W - 270);
  if (i === list.tithe) {
    if (list.sealed) { Sfx.denied(); g.toast = { text: tr('tithe.sealed'), t: 2.2 }; return; }
    Boons.tithe(g);
    Stats.add('tithes');
    Deeds.on('tithe');
    Sfx.curse();
    fxText(g, tx, p.y - 150, tr('tithe.paid', { n: fmtInt(p.maxHp) }), '#ff7a6a', 16, 2.6);
  } else {
    const id = list[i], lv = Boons.curseLvOf(p, id) + 1;
    Boons.curse(g, id);
    Stats.add('cursesBorne');
    Deeds.on('curse');
    Sfx.curse();
    fxText(g, tx, p.y - 150, tr(lv > 1 ? 'curse.takenWorse' : 'curse.taken', { name: tr('curse.' + id + '.name') }), '#c88aff', 15, 2.6);
  }
  g.boonChoices = null;
  setState('PLAYING');
  descend();
}

// nächster Kreis: neue Reichsfolge, Ereignisse und Schatten von vorn; „Neues zuerst“ (g.visited) gilt weiter
function descend() {
  g.circlePending = false;
  g.circle++; g.circleGate = true;
  g.ng = Math.min(NG_MAX, g.circle - 1);
  Stats.circleReached(g.circle);
  Deeds.on('circle', g.circle);     // Ruhmestaten (Ungebrochen, Kein Zehnt) und Lohn der Tiefe
  rollDream();
  g.eventBag = []; g.eventWave = 0; g.eventCount = {}; g.bossesSlain = [];
  g.wave = 0;
  summonMerchant();
  setRunestone();
}

// Banner in die Schlange: make() liefert { title, sub } und wird beim Sprachwechsel neu aufgerufen (toggleLang in
// js/menu.js) – Werte, die sich danach noch ändern, vorher in Konstanten festhalten
function pushBanner(make, opts = {}) {
  const b = { ...make(), ...opts, t: 0, make };
  g.banners.push(b);
  return b;
}

// Banner beim Durchschreiten des Tors: römische Ziffer, darunter ein Spruch je Kreis (wiederholt sich ab dem zehnten)
function circleBanner() {
  const c = g.circle;
  pushBanner(() => { const lines = tr('circle.lines'); return { title: tr('circle.title', { n: roman(c) }), sub: lines[(c - 1) % lines.length] }; }, { dur: 3.4, boss: true, sfx: 'omen' });
}

// Blutreliquie: zusätzliche gewöhnliche Segenswahl mitten im Laden (verbotene Reliquie: seltene Segen)
function openBoonFromShop(rare) {
  g.boonRare = !!rare;
  g.boonChoices = Boons.roll(g.player, !!rare);
  g.boonSel = 0;
  g.boonFrom = 'SHOP';
  setState('BOON');
}

// Ahnenschädel: in dieser Segenswahl wurde noch nicht gewürfelt
const ancestorFree = () => Shop.level(g.player, 'ancestor') > 0 && !!g.boonChoices && !g.boonChoices.rerolled;

function updateBoon() {
  const n = g.boonChoices.length;
  // Knochenwürfel: neue Karten – mit dem Ahnenschädel (Arkana) der erste Wurf jeder Wahl umsonst
  const free = ancestorFree();
  if (Controls.pressed('reroll') && (free || g.player.dice > 0)) {
    if (!free) g.player.dice--;
    Stats.add('dice');
    const rolls = (g.boonChoices.rolls || 0) + 1;   // Würfe in dieser Wahl (Ruhmestat „Würfel des Zweifels“)
    g.boonChoices = g.boonChoices.curse ? Boons.curseRoll(g.player) : Boons.roll(g.player, g.boonRare);
    g.boonChoices.rerolled = true;
    g.boonChoices.rolls = rolls;
    Deeds.on('reroll', rolls);
    g.boonSel = 0;
    g.boonRollT = 0.35;
    Sfx.dice();
    return;
  }
  const hov = Hits.hover('boon'), click = Hits.click('boon');
  if (click) { chooseBoon(click.i); return; }
  if (hov && hov.i !== g.boonSel) { g.boonSel = hov.i; Sfx.select(); }
  if (navPressed('Left') || Input.wasPressed(['WheelUp'])) { g.boonSel = (g.boonSel + n - 1) % n; Sfx.select(); }
  else if (navPressed('Right') || Input.wasPressed(['WheelDown'])) { g.boonSel = (g.boonSel + 1) % n; Sfx.select(); }
  for (let i = 0; i < n; i++) {
    if (Input.wasPressed(['Digit' + (i + 1), 'Numpad' + (i + 1)])) { chooseBoon(i); return; }
  }
  if (Input.wasPressed(KEYS.start) || Controls.pressedKey('slash')) chooseBoon(g.boonSel);
}

/* ---------- Abschnittsende: Händler und Tore ---------- */
const MERCHANT = { dist: 260, reach: 100, arrive: 1.0 };
// gap = Abstand zweier Tore, lieBeat = so lange flackert ein Trugportal nach jedem Herzschlag in sein wahres Ziel
const GATE = { dist: 260, gap: 200, reach: 44, open: 1.0, enter: 0.7, shut: 0.3, lieBeat: 0.15 };   // shut = Knochenwürfel: so lange schließen sich die Tore

/* ---------- Portalwahl (Reichsfolge g.realmOrder, js/biomes.js) ----------
   ns = Platz des nächsten Reichs (0 = Ruinen beim NG+-Start, 1–3 = mittlere Reiche, 4 = Hölle).
   Angeboten werden mittlere Reiche, die dieser Durchgang noch nicht betreten hat, unbesuchte zuerst. */
const offerPool = (ns) => { const done = realmOrder().slice(0, ns); return MID_REALMS.filter((id) => !done.includes(id)); };
// zufällig gemischt, dann stabil nach Besuch sortiert: unbesucht vorn, danach das am längsten nicht gesehene
const offerRank = (ids) => ids.map((id) => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map((e) => e[1])
  .sort((a, b) => (g.visited[a] || 0) - (g.visited[b] || 0));

// Angebot für Platz ns (1–2 Reiche); avoid = bisheriges Paar (Knochenwürfel: ein anderes Paar).
// ?portals=a,b erzwingt nur das nächste Angebot dieses Seitenaufrufs (rollOffer.forced = dieses Angebot war erzwungen)
let portalsLeft = !!START_PORTALS;
function rollOffer(ns, avoid) {
  rollOffer.forced = false;
  if (ns <= 0) return [REALM_IDS[0]];
  if (ns >= 4) return [REALM_IDS[REALM_IDS.length - 1]];
  if (START_REALMS) return [START_REALMS[ns]];
  const pool = offerPool(ns);
  const forced = portalsLeft && START_PORTALS.filter((id) => pool.includes(id));
  if (forced && forced.length) { portalsLeft = false; rollOffer.forced = true; return forced.slice(0, 2); }
  const r = offerRank(pool);
  if (r.length <= 2) return r;
  for (let i = 0; i < r.length; i++) {
    for (let j = i + 1; j < r.length; j++) {
      if (!avoid || !(avoid.includes(r[i]) && avoid.includes(r[j]))) return Math.random() < 0.5 ? [r[i], r[j]] : [r[j], r[i]];
    }
  }
  return r.slice(0, 2);
}

// Trugportal (Albtraum, ?lie=1 auf jeder Stufe): ein Tor zeigt sein Reich, führt aber in ein drittes – { i, to } oder null
function rollLie(list, ns) {
  if (list.length < 2 || START_REALMS || START_LIE === 0 || !(runTier().dream || START_LIE === 1)) return null;
  const rest = offerRank(offerPool(ns).filter((id) => !list.includes(id)));
  return rest.length ? { i: Math.random() < 0.5 ? 0 : 1, to: rest[0] } : null;
}

// Knochenwürfel vor den Toren: einmal je Händler, nur wenn es ein anderes Paar geben kann
const gateRerollable = () => {
  const gt = g.gate;
  return !!gt && gt.list.length === 2 && !gt.rerolled && !START_REALMS && !(g.offer && g.offer.forced) && offerPool(gt.ns).length > 2;
};

// Plätze der Tore: gegenüber dem Händler, sonst hinter ihm (wie früher das einzelne Tor)
function gateSpots(p, side, mx, n) {
  const fit = (xs) => xs.every((x) => x >= 140 && x <= ARENA_W - 140);
  let xs = (n === 1 ? [GATE.dist] : [GATE.dist - GATE.gap / 2, GATE.dist + GATE.gap / 2]).map((d) => p.x - side * d);
  if (!fit(xs)) xs = (n === 1 ? [GATE.dist] : [GATE.gap, 2 * GATE.gap]).map((d) => mx + side * d);
  return xs.map((x) => clamp(x, 140, ARENA_W - 140));
}

// Tore nach dem Angebot g.offer aufstellen (bzw. mit neuem Angebot an denselben Plätzen neu öffnen).
// Die Heimsuchung gehört zum Tor (Index), nicht zum Ziel – sie stimmt auch am Trugportal
function openGates(xs) {
  const off = g.offer, hs = ensureGateHaunts(off);
  g.gate = {
    t: 0, state: 'open', ns: off.ns, rerolled: off.rerolled, sel: -1,
    list: off.list.map((id, i) => ({ x: xs[i], biome: id, to: off.lie && off.lie.i === i ? off.lie.to : id, haunt: hs[i].slice() })),
  };
  for (const gt of g.gate.list) {
    Render.prepare(gt.biome);
    Render.prepare(gt.to);
    fxBurst(g, gt.x, GROUND_Y - 80, {
      n: 30, jx: 10, jy: 70, colors: gateColors(gt.biome),
      angle: -Math.PI / 2, spread: 3, speed: [20, 110], life: [0.6, 1.3], grav: -30, add: true, ground: false,
    });
  }
}

// Händler tritt auf der einen Seite des Barbaren aus einem Portal, auf der anderen
// öffnen sich die Tore zur Wahl des nächsten Reichs (ist dort kein Platz: hinter dem Händler)
// ngStart = zu Beginn eines New Game+ (eigener Untertitel)
function summonMerchant(ngStart) {
  const p = g.player;
  // Abschnitts-Vorräte (Kriegsbemalung, Steinhautsalbe …) verlöschen mit seinem Erscheinen
  const gone = expireBuffs(g);
  if (gone.length) g.toast = { text: tr('toast.buffsFade', { names: gone.map((id) => tr('shop.' + id + '.name')).join(', ') }), t: 2.6 };
  const side = p.x < ARENA_W / 2 ? 1 : -1;
  const x = clamp(p.x + side * MERCHANT.dist, 140, ARENA_W - 140);
  g.merchant = { x, cart: side, t: 0, state: 'arrive', greet: (Math.random() * 1000) | 0, bought: {}, rerolled: false };
  g.shopTab = 0; g.shopSel = 0; g.shopTop = 0; g.shopSelBy = {};
  // Wucherbrief: erst wird die Schuld eingetrieben, dann legt der Händler eine neue Auslage aus
  settleDebt(g);
  Shop.rollStock(g);
  g.sectionMouse = false;
  // Schwur des Unbeugsamen (Höllenware): „Unbeugsam“ lädt sich neu
  if (p.mods.oath) p.mods.undying = true;
  g.portals.push({ x, t: 0, dur: 1.3, h: 96 });
  fxBurst(g, x, GROUND_Y - 50, {
    n: 22, jx: 14, jy: 46, colors: ['#5a2a7a', '#8a4ab0', '#ffd34a'],
    angle: -Math.PI / 2, spread: 2.5, speed: [10, 70], life: [0.5, 1.1], grav: -40, add: true, ground: false,
  });

  // Angebot: vom Runenstein übernommen oder neu gewürfelt
  const ns = clamp(Math.floor(g.wave / 5), 0, 4);
  const valid = (o) => o && o.ns === ns && Array.isArray(o.list) && o.list.length
    && o.list.every((id) => (ns === 0 || ns === 4 ? id === realmOrder()[ns] : offerPool(ns).includes(id)));
  if (!valid(g.offer)) {
    const list = rollOffer(ns);
    g.offer = { ns, list, lie: rollLie(list, ns), rerolled: false, forced: rollOffer.forced, haunts: rollGateHaunts(ns, list.length) };
  }
  openGates(gateSpots(p, side, x, g.offer.list.length));

  pushBanner(() => ({ title: tr('shop.arrive'), sub: tr(ngStart ? 'shop.arriveNg' : 'shop.arriveSub') }), { dur: 2.8, elite: true });
  Sfx.merchant();
  Sfx.gate();
}

// Knochenwürfel vor den Toren: neues Paar (und neue Lüge), die Tore schließen sich und gehen neu auf
function rerollGates() {
  const p = g.player, gt = g.gate;
  p.dice--;
  Stats.add('dice');
  Stats.add('portalDice');
  const list = rollOffer(gt.ns, gt.list.map((o) => o.biome));
  g.offer = { ns: gt.ns, list, lie: rollLie(list, gt.ns), rerolled: true, haunts: rollGateHaunts(gt.ns, list.length) };
  p.autoWalk = null;
  gt.state = 'close'; gt.t = 0;     // die Tore schließen sich kurz, dann öffnen sie sich mit neuer Vorschau (updateGate)
  Sfx.dice();
}

// Funkenfarben des Zielabschnitts (erster Partikel-Emitter) plus Torgold
// (Endloser Abstieg: das Tor in den nächsten Kreis glüht rot)
const gateColors = (id) => BIOME[id].embers[0].o.colors.concat(g.circleGate ? ['#c0182a', '#7a0c1a'] : ['#ffd34a']);

const merchantNear = () => !!g.merchant && g.merchant.state === 'idle' && Math.abs(g.player.x - g.merchant.x) < MERCHANT.reach;
// Tor direkt vor dem Barbaren: Index in g.gate.list, sonst -1
function gateNear() {
  const gt = g.gate, p = g.player;
  if (!gt || gt.state !== 'idle' || !p.onGround) return -1;
  let best = -1, bd = GATE.reach;
  gt.list.forEach((o, i) => { const d = Math.abs(p.x - o.x); if (d < bd) { bd = d; best = i; } });
  return best;
}

function updateSectionEnd(dt) {
  const m = g.merchant, gt = g.gate;
  if (m) {
    m.t += dt;
    if (m.state === 'arrive' && m.t >= MERCHANT.arrive) { m.state = 'idle'; m.t = 0; }
  }
  gt.t += dt;
  if (gt.state === 'open' && gt.t >= GATE.open) { gt.state = 'idle'; gt.t = 0; }
  if (gt.state === 'close') {
    if (gt.t >= GATE.shut) { openGates(gt.list.map((o) => o.x)); Sfx.gate(); }
    return;
  }

  // Funken des Zielabschnitts quellen aus den Toren (beim Durchschreiten nur aus dem gewählten)
  gt.list.forEach((o, i) => {
    if (gt.state === 'open' || (gt.state === 'enter' && i !== gt.sel)) return;
    if (Math.random() < dt * (gt.state === 'enter' ? 60 : 8)) {
      fxBurst(g, o.x + rand(-24, 24), GROUND_Y - rand(20, 150), {
        n: 1, colors: gateColors(o.biome), spread: Math.PI * 2, speed: [10, 50],
        life: [0.6, 1.4], size: [1, 2.4], grav: -20, drag: 0.6, add: true, ground: false,
      });
    }
  });

  if (gt.state === 'enter') {
    if (gt.t >= GATE.enter) passGate();
    return;
  }
  // Knochenwürfel: neue Portale (einmal je Händler)
  if (gt.state === 'idle' && gt.list.length > 1 && Controls.pressed('reroll')) {
    if (gateRerollable() && g.player.dice > 0) rerollGates();
    else Sfx.denied();
    return;
  }
  // per Klick angesteuert: am Ziel angekommen öffnet sich der Laden bzw. der Barbar tritt ins Tor
  const aw = g.player.autoWalk, near = gateNear();
  if (aw && aw.target === 'merchant' && merchantNear()) openShop();
  else if (aw && aw.target === 'gate' && near >= 0 && near === aw.i) enterGate(near);
  else if (merchantNear() && interactPressed()) openShop();
  else if (near >= 0 && interactPressed()) enterGate(near);
}

function openShop() {
  g.player.buffer = null;
  g.player.autoWalk = null;
  Sfx.select();
  setState('SHOP');
}

/* Maus am Abschnittsende (vor dem Barbaren-Update, damit ein Klick auf Händler oder Tor
   im Maus-Modus keinen Hieb auslöst): Zeiger zeigen, Händler/Tor anklicken, hinlaufen */
function sectionMouse() {
  if (Input.mouse.moved) g.sectionMouse = true;      // Zeiger erst zeigen, wenn die Maus benutzt wird
  const over = Hits.at('merchant') || Hits.at('gate');
  canvas.style.cursor = !g.sectionMouse ? 'none' : over ? 'pointer' : '';
  if (g.gate.state === 'enter' || g.gate.state === 'close') return;
  const click = Input.wasPressed(['Mouse0']) ? over : null;
  if (!click) return;
  g.sectionMouse = true;
  Input.pressed.delete('Mouse0');
  const p = g.player, target = click.kind;
  if (target === 'merchant' ? merchantNear() : gateNear() === click.i) {
    if (target === 'merchant') openShop(); else enterGate(click.i);
  } else {
    p.autoWalk = { target, i: click.i, x: target === 'merchant' ? g.merchant.x : g.gate.list[click.i].x };
    Sfx.select();
  }
}

// Barbar tritt ins Tor i: es flammt auf, kurz darauf beginnt der nächste Abschnitt
function enterGate(i) {
  const p = g.player, gt = g.gate;
  gt.state = 'enter'; gt.t = 0; gt.sel = i;
  p.autoWalk = null;
  p.buffer = null; p.attack = null; p.blocking = false; p.crouching = false; p.dodge = null;
  p.facing = gt.list[i].x >= p.x ? 1 : -1;
  addShake(g, 4);
  Sfx.gate();
}

function passGate() {
  const p = g.player, m = g.merchant, gt = g.gate, pick = gt.list[Math.max(0, gt.sel)];
  // Portalwahl: das Ziel rückt auf den nächsten Platz der Reichsfolge (ein Trugportal führt woandershin, als es zeigt)
  placeRealm(pick.to, gt.ns);
  g.lied = pick.to !== pick.biome;
  if (g.lied) { Stats.add('lies'); Deeds.on('lie', pick.to); }
  g.haunt = pick.haunt && pick.haunt.length ? { realm: pick.to, ids: pick.haunt.slice() } : null;   // Heimsuchung des Reichs
  g.offer = null;
  if (m) {
    g.portals.push({ x: m.x, t: 0, dur: 1.2, h: 96 });
    g.merchant = null;
  }
  g.gate = null;
  p.autoWalk = null;
  canvas.style.cursor = 'none';
  p.x = ARENA_W / 2; p.vx = 0; p.kbVx = 0;
  g.cam.x = clamp(p.x - VIEW_W / 2, 0, ARENA_W - VIEW_W);
  g.coins = []; g.hazards = [];
  g.mosaicT = Render.MOSAIC_DUR;
  // Endloser Abstieg: ein tieferer Kreis beginnt – noch wartende Banner (Händler, Runenstein) sind vorbei, das Kreis-Banner
  // kommt sofort (sonst begänne die Welle, bevor Kreis und Reich angesagt sind und die Ruinen die Hölle ablösen)
  if (g.circleGate) { g.circleGate = false; g.banners = []; circleBanner(); bark('circle'); }
  startWave(g.wave + 1, 1.6);
}

// Ausschnitt der Warenliste so verschieben, dass die Auswahl sichtbar bleibt
function shopScrollTo(n) {
  g.shopTop = clamp(g.shopTop, g.shopSel - SHOP_ROWS + 1, g.shopSel);
  g.shopTop = clamp(g.shopTop, 0, Math.max(0, n - SHOP_ROWS));
}

// Waren des gewählten Reiters (die Auslage dieses Besuchs)
function shopItems() {
  const tabs = Shop.tabs();
  g.shopTab = clamp(g.shopTab, 0, tabs.length - 1);
  return Shop.items(tabs[g.shopTab]);
}

// Knochenwürfel im Laden: neue Auslage, Auswahl und Ausschnitt springen nach oben
function rerollShop() {
  Shop.reroll(g);
  g.shopSel = 0; g.shopTop = 0; g.shopSelBy = {};
  g.shopFlash = null;
  g.shopRollT = 0.35;
  Sfx.dice();
}

// Reiter wechseln; die Auswahl je Reiter bleibt erhalten
function shopTabTo(i) {
  const tabs = Shop.tabs();
  i = (i + tabs.length) % tabs.length;
  if (i === g.shopTab) return;
  g.shopSelBy[tabs[g.shopTab].id] = { sel: g.shopSel, top: g.shopTop };
  g.shopTab = i;
  const memo = g.shopSelBy[tabs[i].id] || { sel: 0, top: 0 };
  g.shopSel = memo.sel; g.shopTop = memo.top;
  g.shopFlash = null;
  Sfx.select();
}

function updateShop() {
  if (g.shopFlash) { g.shopFlash.t -= STEP; if (g.shopFlash.t <= 0) g.shopFlash = null; }
  // zurück in die Arena (der Händler wartet): ESC, Rechtsklick oder Klick auf den Link
  if (Input.wasPressed(KEYS.back) || Input.wasPressed(['Mouse2']) || Hits.click('shopLinks')) { Sfx.select(); setState('PLAYING'); return; }
  const tabClick = Hits.click('shopTab');
  if (tabClick) { shopTabTo(tabClick.i); return; }
  if (navPressed('Left')) { shopTabTo(g.shopTab - 1); return; }
  if (navPressed('Right')) { shopTabTo(g.shopTab + 1); return; }
  // Knochenwürfel: einmal je Besuch eine neue Auslage
  if (Controls.pressed('reroll') || Hits.click('shopReroll')) {
    if (Shop.rerollable(g) && g.player.dice > 0) rerollShop();
    else Sfx.denied();
    return;
  }
  if (g.shopRollT > 0) g.shopRollT = Math.max(0, g.shopRollT - STEP);
  const items = shopItems(), n = items.length;
  if (!n) return;
  g.shopSel = clamp(g.shopSel, 0, n - 1);
  // Zeilen-Hits zählen ab der ersten sichtbaren Zeile (g.shopTop)
  const hov = Hits.hover('shop'), click = Hits.click('shop');
  if (hov && g.shopTop + hov.i !== g.shopSel) { g.shopSel = g.shopTop + hov.i; Sfx.select(); }
  if (click) g.shopSel = g.shopTop + click.i;
  if (navPressed('Up') || Input.wasPressed(['WheelUp'])) { g.shopSel = (g.shopSel + n - 1) % n; Sfx.select(); }
  else if (navPressed('Down') || Input.wasPressed(['WheelDown'])) { g.shopSel = (g.shopSel + 1) % n; Sfx.select(); }
  for (let i = 0; i < Math.min(n, 9); i++) {
    if (Input.wasPressed(['Digit' + (i + 1), 'Numpad' + (i + 1)])) { g.shopSel = i; Sfx.select(); }
  }
  shopScrollTo(n);
  if (!(Input.wasPressed(KEYS.start) || Controls.pressedKey('slash') || click)) return;

  const id = items[g.shopSel];
  const why = Shop.why(g, id);
  if (why) {
    Sfx.denied();
    g.shopFlash = { id, t: 0.5, ok: false, why };
    return;
  }
  Shop.buy(g, id);          // die Blutreliquie wechselt selbst in die Segenswahl
  Sfx.buy();
  g.shopFlash = { id, t: 0.4, ok: true };
}

/* Nächster Gegner nach der Formation der Welle (FORMATIONS, FORM in js/waves.js).
   Gibt die Wartezeit bis zum nächsten Spawn zurück. */
function spawnNext() {
  const f = g.form, D = g.diff, p = g.player;
  switch (f.id) {
    case 'twin': {          // Doppelportal: zwei zugleich, links und rechts
      const s = spawnEnemy(g.queue.shift()) || 1;
      if (g.queue.length && g.enemies.length < D.maxAlive) spawnEnemy(g.queue.shift(), -s);
      return D.spawn * FORM.twinDelay;
    }
    case 'surge':           // Sturmflut: Stöße zu drei, dann eine lange Pause
      if (!f.burst) Sfx.surge();
      spawnEnemy(g.queue.shift());
      f.burst = (f.burst + 1) % FORM.surge;
      return f.burst ? FORM.surgeGap : D.spawn * FORM.surgeRest;
    case 'flank':           // Flanke: erst die eine Seite, ab der Hälfte die andere
      spawnEnemy(g.queue.shift(), f.n++ < f.half ? f.side : -f.side);
      return D.spawn;
    case 'ambush':          // Hinterhalt: jeder vierte in den Rücken des Barbaren
      spawnEnemy(g.queue.shift(), ++f.n % FORM.ambushEvery ? 0 : -(p.facing || 1), !(f.n % FORM.ambushEvery));
      return D.spawn;
    default:                // Rinnsal
      spawnEnemy(g.queue.shift());
      return D.spawn;
  }
}

// side: -1/1 gibt die Seite vor (Formation), 0 = Seitenwahl nach spawnBias; ambush = Hinterhalt mit längerer Vorwarnung.
// Gibt die Seite zurück (Schattenbarbar: undefined).
function spawnEnemy(entry, force = 0, ambush = false) {
  const p = g.player;
  if (entry.shadow) {          // Schattenbarbar: auf der Seite gegenüber dem Barbaren, im Bild (Tribunal: fremder Barbar)
    const s = p.x < g.cam.x + VIEW_W / 2 ? 1 : -1;
    spawnShadow(g, clamp(p.x + s * 300, g.cam.x + 60, g.cam.x + VIEW_W - 60), entry.tribunal ? tribunalOpts(entry) : {});
    return;
  }
  let side = force;
  if (!side) {
    // bevorzugt auf der Seite mit weniger Nahkämpfern, damit sie den Barbaren in die Zange nehmen
    let left = 0, right = 0;
    for (const o of g.enemies) if (!o.dead && !o.T.ranged) { if (o.x < p.x) left++; else right++; }
    const fewer = left < right ? -1 : 1;
    side = left === right ? (Math.random() < 0.5 ? -1 : 1) : (Math.random() < tierAI().spawnBias ? fewer : -fewer);
  }
  const xFor = (s) => clamp(s < 0 ? g.cam.x + 34 : g.cam.x + VIEW_W - 34, Arena.l + 30, Arena.r - 30);
  // zu nah am Barbaren: die andere Seite (ein Hinterhalt wird dann zum gewöhnlichen Auftritt)
  if (Math.abs(xFor(side) - p.x) < (ambush ? FORM.ambushMin : 220)) { side = -side; ambush = false; }
  // Hinterhalt einer Gipfelharpyie: nicht im Rücken, sondern über dem Barbaren (Portal in der Luft)
  const air = ambush && soulOf(entry.type) === 'harpy' && !entry.bounty;
  const x = air ? clamp(p.x - (p.facing || 1) * rand(20, 60), Arena.l + 40, Arena.r - 40) : propClear(g, xFor(side));   // nicht mitten in ein Arena-Objekt
  const e = new Enemy(entry.type, x, g.diff, entry);
  e.facing = p.x >= x ? 1 : -1;
  if (entry.captain || entry.bodyguard) captainSpawn(g, e, entry);   // Hauptmann und Leibwache (js/captains.js)
  if (air) { e.y = GROUND_Y - HARPY.alt; e.fly = true; e.airSpawn = true; }
  if (ambush) e.t += FORM.ambushWarn;   // länger im Portal: Zeit, sich umzudrehen
  // Baals Traum: beim ersten Auftreten eines Typs zeigt eine Rune, wessen Seele er trägt
  if (g.soulSwap && g.soulSwap[e.type] && !e.bounty && !g.soulSeen[e.type]) { g.soulSeen[e.type] = true; e.soulT = DREAM.soulShow; }
  g.enemies.push(e);
  // erwachte Pestratten kommen paarweise aus demselben Portal
  if (soulOf(e.type) === 'plaguerat' && awake() && !entry.twin && !entry.bounty && !entry.elite) {
    const t2 = new Enemy(entry.type, clamp(x + (x < p.x ? -26 : 26), Arena.l + 30, Arena.r - 30), g.diff, { ...entry, twin: true });
    t2.facing = e.facing; t2.t += 0.25; t2.fromDepth = true;
    g.enemies.push(t2);
  }
  enemyPortal(g, e, { dur: 1.1 + (ambush ? FORM.ambushWarn : 0), air: air ? HARPY.alt : 0, dark: !!entry.captain });
  fxBurst(g, x, (air ? e.y : GROUND_Y) - e.h / 2, {
    n: 14, jx: 10, jy: e.h / 2, colors: ['#5a2a7a', '#8a4ab0', '#2a1438'],
    angle: -Math.PI / 2, spread: 2.5, speed: [10, 60], life: [0.5, 1.0], grav: -40, add: true, ground: false,
  });
  return side;
}

// Zeile unter „DU BIST GEFALLEN“: ein Satz zum Reich des Todes (im Abstieg ab Kreis II auch zum Abgrund) oder ein Tipp.
// Wer aufgibt, bekommt nur Tipps; in den ersten Läufen (Bestwelle unter 10) überwiegen sie. Gemerkt wird Schlüssel + Index,
// nicht der Text, damit der Sprachwechsel stimmt. Reihum statt gewürfelt (rotaNext, js/waves.js).
function pickOverLine() {
  const turn = rotaNext('over.turn', g.bestWave < 10 ? 4 : 2);
  let key;
  if (g.gaveUp || turn !== 1) key = isEndless() && rotaNext('over.tipTurn', 3) === 2 ? 'over.tips.endless' : 'over.tips';
  else key = isEndless() && g.circle > 1 && rotaNext('over.abyssTurn', 2) === 1 ? 'over.lines.abyss' : 'over.lines.' + (BIOME[g.biome] ? g.biome : 'ruins');
  return { key, i: rotaNext(key, tr(key).length) };
}

function endRun() {
  g.overLine = pickOverLine();
  Checkpoint.markFallen(g.runId);   // ab jetzt zählt die Tod-Ladung des Runensteins
  Stats.runEnded(g.gaveUp ? 'surrender' : 'death');   // vor recordRun: Bosskampf zählt als Niederlage
  masteryCredit();
  recordRun();          // Testläufe zählen nicht; ein schon eingetragener Lauf wird still aktualisiert
  setState('GAME_OVER');
}

/* ---------- Welt-Update ---------- */
function updateWorld(dt) {
  const p = g.player;

  g.shake = Math.max(0, g.shake - 40 * dt);
  g.hurtFlash = Math.max(0, g.hurtFlash - 1.4 * dt);

  if (g.hitstop > 0) {           // kurzes Einfrieren für wuchtige Treffer
    g.hitstop -= dt;
    return;
  }

  const wdt = p.dead ? dt * 0.45 : dt;     // Zeitlupe beim Tod

  if (g.gate && g.state === 'PLAYING' && !p.dead) sectionMouse();
  if (g.gate && g.gate.state === 'enter') {   // schreitet durchs Tor (in seine Mitte): keine Eingaben
    p.animT += wdt; p.vx = 0;
    p.x = lerp(p.x, g.gate.list[g.gate.sel].x, Math.min(1, wdt * 9));
  }
  else p.update(wdt, g);
  g.meleeGapT = Math.max(0, g.meleeGapT - wdt);
  g.reliefT = Math.max(0, g.reliefT - wdt);
  g.rallyT = Math.max(0, g.rallyT - wdt);
  for (const e of g.enemies) e.update(wdt, g);
  separateEnemies(g, wdt);
  updateJostle(g, wdt);
  updatePincer(g, wdt);
  if (g.boss) g.boss.update(wdt, g);
  if (g.boss && g.boss.bleed) bossBleedTick(g, g.boss, wdt);   // Blutung am Boss (Rhazka, js/combat.js)
  if (!p.dead && g.state === 'PLAYING') { g.runTime += dt; Stats.tick(dt); }
  g.bossTip = Math.max(0, (g.bossTip || 0) - dt);

  // Gegner stapeln sich nicht
  for (let i = 0; i < g.enemies.length; i++) {
    for (let j = i + 1; j < g.enemies.length; j++) {
      const a = g.enemies[i], b = g.enemies[j];
      if (!!a.T.ranged !== !!b.T.ranged) continue;   // Schützen treten hinter die Nahkämpfer, ohne sie zu schieben
      if (a.y < GROUND_Y - 1 || b.y < GROUND_Y - 1) continue;   // wer in der Luft ist, schiebt nicht (Übersprung, Stoß im Gedränge)
      const min = (a.w + b.w) * 0.35;
      const d = b.x - a.x;
      if (Math.abs(d) < min) {
        const push = (min - Math.abs(d)) * 4 * wdt * (d >= 0 ? 1 : -1);
        a.x -= push; b.x += push;
      }
    }
  }

  // Pfeile
  for (const a of g.arrows) {
    if (a.boss) { updateBossShot(g, a, wdt); continue; }   // Geschosse der Bosse (js/bosses.js)
    if (a.lob) { updateLob(g, a, wdt); continue; }   // Bogenwurf: trifft erst beim Aufschlag (js/traits.js)
    const slowA = a.friendly ? 1 : shotSlow(g, a.x);   // Zeitriss, Zeitbann des Leerenkolosses: gegnerische Geschosse halb so schnell
    a.x += a.vx * wdt * slowA;
    if (a.vy) {                        // auf einen Springenden gezielt (spawnProjectile)
      a.y += a.vy * wdt * slowA;
      if (a.y > GROUND_Y - 20) { a.y = GROUND_Y - 20; a.vy = 0; }
    }
    a.life -= wdt;
    if (a.x < Arena.l - 60 || a.x > Arena.r + 60 || a.life <= 0) { a.dead = true; continue; }
    if (a.friendly) {
      if (g.boss && bossMirrorHit(g, a)) { g.hitstop = Math.max(g.hitstop, 0.04); Sfx.hit(); a.dead = true; continue; }
      // zurückgeworfenes Geschoss (Spiegelklinge) trifft Gegner, nicht den Barbaren –
      // nur waagerecht geprüft, sonst flöge es über kleine Schützen (Spinne, Goblin) hinweg
      for (const e of g.enemies) {
        if (e.dead || e.ghost || Math.abs(a.x - e.x) > e.w / 2 + 12) continue;
        // vom Runenspiegel zurückgeworfen: ein Umgebungs-Kill („GESPIEGELT“)
        if (a.mirrored) propHit(g, e, 'mirror', 200, Math.sign(a.vx) || 1, 0.3);
        else hitEnemy(g, e, a.dmg * 2, 200, Math.sign(a.vx) || 1, 'slash', 0.3);
        g.hitstop = Math.max(g.hitstop, 0.04);
        Sfx.hit();
        a.dead = true;
        break;
      }
      continue;
    }
    if (p.dead) continue;
    if (p.whirl && Math.abs(a.x - p.x) < p.whirl.cfg.radius && Math.abs(a.y - (p.y - 40)) < 70) {
      a.dead = true;
      fxSparks(g, a.x, a.y, -Math.sign(a.vx));
      Sfx.clang();
      continue;
    }
    // Barrikade des Pestbüttels: hält jedes Geschoss auf
    if (g.hazards.length && barrierAt(g, a.x)) { a.dead = true; fxSparks(g, a.x, a.y, -Math.sign(a.vx)); Sfx.clang(); continue; }
    const box = { x: a.x - 12, y: a.y - 2, w: 24, h: 4 };
    if (aabb(box, p.hurtbox())) {
      const r = damagePlayer(g, a.dmg, a.vx > 0 ? a.x - 200 : a.x + 200, { slow: a.slow, src: a.src, unblockable: a.unblockable, shot: true, shooter: a.shooter });
      // Klageschrei der Banshee: raubt Wut, verschärft taumelt der Barbar kurz
      if (a.drain && (r === 'hit' || r === 'blocked')) {
        p.energy = Math.max(0, p.energy - a.drain);
        if (p.energy < ENERGY.max) p.energyReady = false;
        if (a.daze) { p.landT = Math.max(p.landT, a.daze); p.hurtT = Math.max(p.hurtT, a.daze); }
        fxText(g, p.x, p.y - 132, tr('fx.wailed'), '#c8d8ff', 14, 0.9);
      }
      // Leinenharpune: ein voller Treffer reißt den Barbaren zum Harpunier heran (geblockt oder geduckt nicht)
      if (a.line && r === 'hit') pullPlayer(g, a.owner);
      // Eisschamane: ein voller Treffer gibt einen Frost-Stapel
      if (a.frost && r === 'hit') frostPlayer(g, a.src);
      if (r === 'perfect' && p.mods.mirror) {
        a.vx = -a.vx; a.vy = 0; a.friendly = true; a.life = 3; a.line = false;
        fxText(g, p.x, p.y - 132, tr('fx.reflect'), '#b8cfff', 14, 0.9);
      } else if (r !== 'ignored') a.dead = true;
    }
  }
  g.arrows = g.arrows.filter((a) => !a.dead);
  g.enemies = g.enemies.filter((e) => !e.dead);
  updateHazards(g, wdt);
  updateProps(g, wdt);           // Arena-Objekte (js/arena.js)
  updateAshNight(g, wdt);
  updateCoins(g, wdt);

  // Wellenablauf
  if (!p.dead) {
    if (g.gate) updateSectionEnd(dt);         // Händler und Tor da: keine Gegner
    else if (g.boonT > 0) {            // Welle geschafft – gleich folgt die Segenswahl
      g.boonT -= dt;
      if (g.boonT <= 0) openBoon();
    } else if (g.vowT > 0) {           // freie Welle geschafft – selten folgt die Bluteid-Tafel, sonst die nächste Welle (js/vows.js)
      g.vowT -= dt;
      if (g.vowT <= 0) afterFreeWave();
    } else if (g.stage !== 'wave') { /* Bosskampf: der Boss lenkt sich selbst (js/bosses.js) */ }
    else if (g.waveIntroT > 0) g.waveIntroT -= dt;
    else {
      updateIncidents(g, wdt);                  // Zwischenfälle, Blutaltar, Lavaflut, Erdbeben (js/incidents.js)
      warbandTick(g, wdt);                      // Leibgarde: die Horde heilt, solange ihr Hauptmann lebt (js/captains.js)
      hauntTick(g, wdt);                        // Aschenregen (Heimsuchung, js/hauntings.js)
      g.spawnT -= dt;
      if (g.tribunal) tribunalTick(g, wdt);     // Schattentribunal: höchstens zwei Schatten zugleich (js/shadow.js)
      else if (g.queue.length && g.enemies.length < g.diff.maxAlive && g.spawnT <= 0) g.spawnT = spawnNext();
      // glimmende Aschehäufchen und ein ausstehender Zwischenfall halten das Ende auf
      if (!g.queue.length && g.enemies.length === 0 && !ashPending(g) && !incidentPending(g)) waveCleared();
    }
  } else {
    g.deathT += dt;
    if (g.deathT > 1.9 && g.state === 'PLAYING') endRun();
  }

  // Glut-Aura bei voller Energie
  if (p.energy >= ENERGY.max && !p.dead) {
    g.auraT -= dt;
    if (g.auraT <= 0) {
      g.auraT = 0.05;
      fxBurst(g, p.x, p.y - 40, { n: 1, jx: 18, jy: 30, colors: ['#ffb35a', '#ff7a2a', '#ffd34a'], angle: -Math.PI / 2, spread: 0.6, speed: [30, 80], life: [0.4, 0.8], size: [1, 2.2], grav: -40, add: true, ground: false });
    }
  }
  // Glut des Elite-Champions
  for (const e of g.enemies) {
    if (e.elite && Math.random() < 0.4) {
      fxBurst(g, e.x, e.y - e.h / 2, { n: 1, jx: e.w / 2, jy: e.h / 2, colors: ['#ff7a2a', '#ffb35a'], angle: -Math.PI / 2, spread: 0.6, speed: [30, 70], life: [0.4, 0.9], size: [1, 2.4], grav: -50, add: true, ground: false });
    }
  }

  updateCamera(dt);
}

function updateCamera(dt) {
  const target = clamp(g.player.x - VIEW_W / 2, Arena.l, Math.max(Arena.l, Arena.r - VIEW_W));
  g.cam.x += (target - g.cam.x) * Math.min(1, 6 * dt);
}

// ein Partikel des Reichs. Hinten und vorn läuft dieselbe Bewegung langsamer bzw. schneller ab, x zählt im Parallax der Tiefe
function emitMote(em, z) {
  const Z = MOTE_Z[z], k = Z.speed;
  if (Z.max && g.particles.filter((pt) => pt.z === z).length >= Z.max) return;
  const y = em.at === 'ground' ? GROUND_Y + (z === 'back' ? -rand(0, 24) : z === 'front' ? rand(20, 60) : rand(0, 20))
    : em.at === 'top' ? rand(-10, 60) : rand(GROUND_Y - 320, GROUND_Y - 30);
  fxBurst(g, g.cam.x * Z.par + rand(-40, VIEW_W + 40), y, { n: 1, ...em.o });
  if (z === 'play') return;
  const pt = g.particles[g.particles.length - 1];
  pt.z = z; pt.ground = false;
  pt.vx *= k; pt.vy *= k; pt.grav *= k * k; pt.drag *= k; pt.life /= k; pt.max /= k;
}

function updateFx(dt) {
  // Glutfunken steigen aus dem Boden
  // Partikel des Abschnitts (Glut, Glühwürmchen, Staub …)
  const B = BIOME[g.biome];
  B.embers.forEach((em, i) => {
    g.emitT[i] = (g.emitT[i] || 0) - dt;
    while (g.emitT[i] <= 0) {
      g.emitT[i] += em.every;
      const n = g.emitN[i] = (g.emitN[i] || 0) + 1;
      emitMote(em, Array.isArray(em.z) ? em.z[n % em.z.length] : em.z || 'play');
    }
  });
  // Funken der Lichtquellen
  const sp = B.light.spark;
  for (const tx of TORCH_X) {
    if (Math.random() < dt * (sp.rate || 5)) {
      fxBurst(g, tx + (B.light.dx || 0) + rand(-6, 6), GROUND_Y - sp.y, { n: 1, colors: sp.colors, angle: -Math.PI / 2, spread: 0.8, speed: [20, 70], life: [0.6, 1.4], size: [0.8, 1.8], grav: -30, drag: 0.5, add: true, ground: false });
    }
  }

  for (const pt of g.particles) {
    pt.vy += pt.grav * dt;
    const d = Math.max(0, 1 - pt.drag * dt);
    pt.vx *= d; pt.vy *= pt.grav < 0 ? Math.max(0, 1 - pt.drag * 0.3 * dt) : 1;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.ground && pt.y > GROUND_Y + 4) { pt.y = GROUND_Y + 4; pt.vy *= -0.2; pt.vx *= 0.5; }
    pt.life -= dt;
  }
  g.particles = g.particles.filter((pt) => pt.life > 0);
  if (g.particles.length > 900) g.particles.splice(0, g.particles.length - 900);

  for (const t of g.texts) { t.y += t.vy * dt; t.vy *= Math.max(0, 1 - 2.5 * dt); t.life -= dt; }
  g.texts = g.texts.filter((t) => t.life > 0);

  for (const po of g.portals) { po.near = po.near || (g.player.x >= po.x ? 1 : -1); po.t += dt; }   // near: dort liegt die vordere Hälfte des Rings
  g.portals = g.portals.filter((po) => po.t < po.dur);
  for (const rg of g.rings) rg.t += dt;                  // Schockwellen des Erdspalters
  g.rings = g.rings.filter((rg) => rg.t < rg.dur);

  if (g.banners.length) {
    const b = g.banners[0];
    if (b.biome && b.t === 0) enterBiome(b.biome);
    if (b.sfx && b.t === 0) Sfx[b.sfx]();
    b.t += dt;
    if (b.t >= b.dur) g.banners.shift();
  }
  updateBark(dt);
  if (g.toast) { g.toast.t -= dt; if (g.toast.t <= 0) g.toast = null; }
}

/* ---------- Schritt der Zustandsmaschine ---------- */
// Musik (js/audio.js): Thema des Abschnitts oder des Bosses; Pause, Segenswahl und Händler dämpfen nur.
// Schicht: Welle im Abschnitt (nach dem Boss nur die Grundschicht) bzw. Phase des Bosses.
function musicState(fromPause) {
  // Vorspiel und Enden: mit jeder Seite kommt eine Schicht dazu. Noten werden 0,15 s im Voraus geplant, darum gilt die neue
  // Schicht schon kurz vor dem Umblättern – sonst fehlte ihr der erste Schlag des Takts
  if (g.state === 'STORY' && !ngStory(g.story.kind)) return { track: 'story.' + g.story.kind, layer: g.story.page + (g.story.len - g.story.clock < 0.2 ? 1 : 0) };
  const run = g.state === 'PLAYING' || g.state === 'BOON' || g.state === 'WAGER' || g.state === 'VOW' || g.state === 'SHOP' || g.state === 'PAUSED' || fromPause;
  if (!run || g.player.dead) return null;
  const muffle = g.state !== 'PLAYING', b = g.boss;
  if (b) return b.dead ? null : { track: 'boss.' + b.id, layer: b.phase, muffle };
  // Reichsthemen je Stufe gestimmt; im Albdruck (Baals Traum) verstummt alles außer dem Herzschlag
  return { track: g.biome, layer: g.stage === 'after' ? 0 : Math.max(0, (g.wave - 1) % 5), muffle, tier: lookTier().look, tempo: lookTier().music, hush: !muffle && terrorK(g) > 0.5 };
}

function step(dt) {
  Pad.poll();
  g.time += dt;
  g.stateT += dt;
  g.mosaicT = Math.max(0, g.mosaicT - dt);
  // Stufen-Atmosphäre (js/render.js drawTierSky / drawTierAtmosphere): Ton im Takt des Bildes, nur im Kampf
  if (g.state === 'PLAYING' && !g.player.dead) {
    const look = lookTier().look;
    if ((look === 1 || look === 3 || hauntOn('stormsky')) && tierFlash(g.time) < dt) Sfx.thunder(0.8);   // Gewitterhimmel (Heimsuchung)
    if ((look === 2 || look === 3) && tierBeat(g.time) < dt) Sfx.heartbeat(terrorWarnBeat(g));   // vor dem Albdruck doppelt und lauter
  }

  // Während der Namenseingabe sind M, T und C Buchstaben, keine Kürzel
  if (!Input.typing && Controls.pressed('mute')) toggleMute();
  if (!Input.typing && Controls.pressed('lang')) toggleLang();
  if (!Input.typing && Controls.pressed('crt')) toggleCrt();
  if (!Input.typing && Controls.pressed('fullscreen')) toggleFullscreen();

  // Untermenüs aus der Pause: die Arena bleibt eingefroren
  const fromPause = (g.state === 'OPTIONS' && g.optionsFrom === 'PAUSED')
    || (g.state === 'BINDINGS' && bindingsOrigin() === 'PAUSED')
    || (g.state === 'CONTROLS' && controlsOrigin() === 'PAUSED')
    || g.state === 'STATUS' || g.state === 'DEV' || (g.state === 'DEEDS' && g.deedsView.from === 'PAUSED');

  switch (g.state) {
    // Startbildschirm: wartet auf die erste Eingabe, damit der Browser den Ton freigibt (nur ohne Ladebildschirm, der fragt sonst selbst)
    case 'WAKE': {
      const w = g.wake;
      if (!w.lit) {
        // Controller-Tasten geben den Ton im Browser nicht frei – hier zählen nur Taste und Klick
        if (w.waitT < 0 && [...Input.pressed].some((c) => !isPadCode(c))) w.waitT = 0;
        else if (w.waitT >= 0) w.waitT += dt;
        // erst zünden, wenn der Ton wirklich läuft (Esc gibt ihn z. B. nicht frei) – notfalls stumm weiter
        if (w.waitT >= 0 && (Sfx.running() || w.waitT > WAKE_WAIT)) {
          w.lit = true; w.litT = 0;
          Sfx.ignite();
        }
      } else {
        w.litT += dt;
        if (w.litT >= WAKE_FLARE) setState('INTRO');
      }
      break;
    }

    case 'INTRO':
      // Studio-Logo: nach INTRO_DUR oder bei jeder Eingabe ins Hauptmenü (die Eingabe selbst wählt nichts)
      if (!g.introPinged && g.stateT >= INTRO_PING) { g.introPinged = true; Sfx.ping(); }
      if (g.stateT >= INTRO_DUR || (g.stateT > 0.15 && Input.pressed.size > 0)) setState('TITLE');
      break;

    case 'TITLE':
      g.player.animT += dt;
      updateFx(dt);
      // Neue Spielversion (js/update.js): Klick aufs Banner oder U lädt sie; dabei ruht das Menü,
      // damit das Neuladen keinen eben begonnenen Lauf abbricht
      Updater.poll();
      if (Updater.loading) { canvas.style.cursor = ''; break; }
      if (g.stateT > 0.2 && Updater.latest && (Hits.click('update') || Input.wasPressed(KEYS.update))) { Sfx.select(); Updater.load(); break; }
      // Versions-Plakette: Zeiger wird zur Hand, Klick oder N öffnet die Chronik
      canvas.style.cursor = Hits.at('badge') || Hits.at('update') ? 'pointer' : '';
      if (g.stateT > 0.2 && (Hits.click('badge') || Input.wasPressed(KEYS.changelog))) { openChangelog(); break; }
      // Ruhmestaten beim ersten Start nachträglich errungen: einmal ein Hinweis
      if (Deeds.any()) { const n = Deeds.takeNote(); if (n) g.toast = { text: tr(n === 1 ? 'deeds.retroHintOne' : 'deeds.retroHint', { n: fmtInt(n) }), t: 4.5 }; }
      if (g.stateT > 0.2) tileNav('main', MENUS.main());
      break;

    // Chronik der Versionen (js/menu.js) vor der Titel-Szene
    case 'CHANGELOG':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateChangelog(dt);
      break;

    case 'SELECT':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateSelect();
      break;

    case 'HEROINFO':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateHeroInfo();
      break;

    case 'GUISE':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateGuise();
      break;

    // Meisterschaft (js/mastery.js) vor der Titel-Szene
    case 'MASTERY':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateMasteryView();
      break;

    // Ruhmestaten (js/deeds.js): vor der Titel-Szene bzw. aus der Pause über der eingefrorenen Arena
    case 'DEEDS':
      if (!fromPause) { g.player.animT += dt; updateFx(dt); }
      if (g.stateT > 0.2) updateDeeds();
      break;

    // Statistik (js/stats.js) vor der Titel-Szene
    case 'STATS':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateStats();
      break;

    case 'TIER':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateTier();
      break;

    case 'DESCENT':
      updateFx(dt);
      if (g.stateT > 0.2 && menuNav('descent', MENUS.descent()) === 'back') { Sfx.select(); setState('TITLE'); }
      break;

    case 'STORY':
      updateStory(dt);
      break;

    case 'CONTROLS': {
      if (!fromPause) { g.player.animT += dt; updateFx(dt); }
      if (g.stateT <= 0.2) break;
      const link = Hits.click('ctrlLinks');
      // Seiten blättern: Reiter, Pfeile / Bewegungstasten, Mausrad, Schultertasten (Tab öffnet die Belegung)
      const tab = Hits.click('ctrlTab');
      if (tab) { controlsPageTo(tab.i); break; }
      if (navPressed('Left') || Input.wasPressed(['WheelUp', 'PadLB'])) { controlsPageTo(g.controlsPage - 1); break; }
      if (navPressed('Right') || Input.wasPressed(['WheelDown', 'PadRB'])) { controlsPageTo(g.controlsPage + 1); break; }
      if (Input.wasPressed(KEYS.openBinds) || (link && link.id === 'binds')) { Sfx.select(); openBindings('CONTROLS'); }
      else if (g.controlsFrom === 'SELECT') {
        // vor dem Kampf: bleibt stehen, bis ENTER, Wirbel oder Klick den Lauf startet
        if (Input.wasPressed(KEYS.start) || Controls.pressed('special') || (link && link.id === 'start')) { Sfx.select(); resetRun(g.startTier); }
        else if (Input.wasPressed(KEYS.back)) { Sfx.select(); setState(ngUnlocked() > 0 && !isEndless() ? 'TIER' : 'SELECT'); }
      } else if (Input.wasPressed(KEYS.start) || Input.wasPressed(KEYS.back) || (link && link.id === 'back')) {
        Sfx.select();
        setState(g.controlsFrom);
      }
      break;
    }

    case 'OPTIONS':
      if (!fromPause) { g.player.animT += dt; updateFx(dt); }
      if (g.stateT > 0.2 && menuNav('options', MENUS.options()) === 'back') closeOptions();
      break;

    // Fortschritt zurücksetzen (js/menu.js) vor der Titel-Szene
    case 'RESET':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 0.2) updateReset();
      break;

    case 'BINDINGS':
      if (!fromPause) { g.player.animT += dt; updateFx(dt); }
      if (g.stateT > 0.2) updateBindings();
      break;

    case 'PLAYING':
      if ((Input.wasPressed(KEYS.pause) || Controls.pressed('pause')) && !g.player.dead) { setState('PAUSED'); break; }
      if (Controls.pressed('help')) g.showHelp = !g.showHelp;
      if (Dev.keys()) break;   // Developer-Modus: Schnelltasten (Dev-Menü öffnet sich)
      Dev.tick();
      g.hintT = Math.max(0, g.hintT - dt);
      updateWorld(dt);
      updateFx(dt);
      masteryLiveTick(dt);
      Deeds.tick(dt);       // Ruhmestaten: Zustände im Bosskampf, Plakette
      break;

    case 'BOON':
      updateFx(dt);
      g.boonRollT = Math.max(0, g.boonRollT - dt);
      if (g.stateT > 0.5) updateBoon();   // Sperrfenster: ein Hieb aus dem Kampf wählt nicht aus Versehen
      break;

    case 'WAGER':         // Baals Wette (js/incidents.js): die Arena steht still, bis gewählt ist
      updateFx(dt);
      if (g.stateT > 0.5) updateWager(dt);   // Sperrfenster wie bei der Segenswahl
      break;

    case 'VOW':           // Bluteid und Vorzeichen (js/vows.js): die Arena steht still, bis gewählt ist
      updateFx(dt);
      if (g.stateT > 0.5) updateVow();
      break;

    case 'SHOP':
      g.player.animT += dt;
      if (g.merchant) g.merchant.t += dt;   // Laterne pendelt weiter
      if (g.gate) g.gate.t += dt;           // Tor wirbelt weiter
      updateFx(dt);
      if (g.stateT > 0.3) updateShop();
      break;

    case 'PAUSED':
      Updater.poll();
      if (g.stateT <= 0.15) break;
      if (g.confirm) {
        // Rückfrage („Lauf aufgeben?“ / „Speichern & Beenden?“): ESC / P heißt Nein
        if (menuNav('confirm', MENUS.confirm()) === 'back' || Controls.pressedKey('pause')) { Sfx.select(); g.confirm = null; }
      } else if (Input.wasPressed(KEYS.pause) || Controls.pressedKey('pause')) { Sfx.select(); setState('PLAYING'); }
      else if (Dev.on && Input.wasPressed(DEV_KEYS.menu)) Dev.open();
      else menuNav('pause', MENUS.pause());
      break;

    // Dev-Menü (js/dev.js): die Arena bleibt eingefroren
    case 'DEV':
      if (g.stateT > 0.15) updateDev();
      break;

    // Status-Bildschirm (js/status.js): die Arena bleibt eingefroren
    case 'STATUS':
      if (g.stateT > 0.15) updateStatus();
      break;

    case 'GAME_OVER':
      updateWorld(dt);
      updateFx(dt);
      masteryTick();
      if (g.stateT <= 0.8) break;
      if (g.entry) {
        if (Input.typing) updateNameEntry();
        else Input.typing = true;   // erst ab jetzt tippen – Tasten aus dem Kampf zählen nicht
      } else {
        const items = MENUS.over(), main = items.findIndex((it) => it.id === 'main');
        if (menuNav('over', items) === 'back' && g.menuSel.over !== main) {
          g.menuSel.over = main;     // ESC: Zeiger springt auf „Hauptmenü“
          Sfx.select();
        }
      }
      break;

    // Abspann und wahres Ende (js/credits.js)
    case 'CREDITS':
      updateFx(dt);
      updateCredits(dt);
      break;

    case 'ENDING':
      g.player.animT += dt;
      updateFx(dt);
      if (g.stateT > 1.2) menuNav('ending', MENUS.ending());
      break;

    // Sieg: Namenseingabe, dann einmal die Ruhmeshalle, danach New Game+ oder Hauptmenü
    case 'VICTORY':
      g.player.animT += dt;
      updateFx(dt);
      masteryTick();
      if (g.stateT <= 0.8) break;
      if (g.entry) {
        if (Input.typing) updateNameEntry();
        else Input.typing = true;
      } else if (!g.victoryScores) {
        g.victoryScores = true;
        openScores('VICTORY');
      } else menuNav('victory', MENUS.victory());
      break;

    case 'SCORES': {
      if (g.scoresFrom === 'GAME_OVER') updateWorld(dt);
      else g.player.animT += dt;
      updateFx(dt);
      if (g.stateT < 0.2) break;
      // Reiter: Blutarena / Abgrund
      const tabClick = Hits.click('scoresTab');
      if (tabClick || navPressed('Left') || navPressed('Right') || Input.wasPressed(KEYS.bindTab)) {
        const to = tabClick ? tabClick.i : 1 - (g.scoresTab || 0);
        if (to !== (g.scoresTab || 0)) { g.scoresTab = to; Sfx.select(); }
        break;
      }
      const link = Hits.click('scoreLinks');
      const id = link ? link.id
        : Input.wasPressed(KEYS.start) || Input.wasPressed(KEYS.back) ? 'back'
        : Input.wasPressed(KEYS.exportScores) ? 'export'
        : Input.wasPressed(KEYS.importScores) ? 'import' : null;
      if (id === 'back') {
        Sfx.select();
        setState(g.scoresFrom);
        if (g.scoresFrom === 'GAME_OVER' || g.scoresFrom === 'VICTORY') g.stateT = 0.81;   // Menü sofort, ohne erneutes Einblenden
        if (g.scoresFrom === 'VICTORY') g.victoryScores = true;
      }
      else if (id === 'export') {
        Scores.exportFile();
        g.toast = { text: tr('toast.exported'), t: 1.8 };
      } else if (id === 'import') {
        Input.reset();
        Scores.importFile(importDone);
      }
      break;
    }
  }

  Sfx.update(dt, musicState(fromPause));
  if (g.state === 'CREDITS') Sfx.creditsTheme(dt, g.credits && g.credits.kind);
  Input.endStep();
}

/* ---------- Spielschleife (feste Schrittweite) ---------- */
let last = performance.now();
let acc = 0;

function frame(now) {
  let dt = (now - last) / 1000;
  const real = dt;
  last = now;
  if (dt > 0.25) dt = 0.25;
  Dev.frame(now);
  acc += dt * Dev.speed;   // Developer-Modus: Zeitlupe / Zeitraffer
  while (acc >= STEP) {
    step(STEP);
    acc -= STEP;
  }
  Render.draw(g, ctx);
  const down = Gfx.watch(real, g.state === 'PLAYING' && Gl.state === 'on');
  if (down) g.toast = { text: tr('toast.gfxDown', { level: tr('gfx.' + down) }), t: 3 };
  requestAnimationFrame(frame);
}

/* ---------- Vollbild ----------
   Echtes Vollbild über die Fullscreen-API (nicht nur das Browser-Vollbild per F11).
   Chrome/Edge: ESC wird per Keyboard Lock abgefangen und pausiert weiter – verlassen durch ESC halten.
   Der Browser erlaubt das Umschalten nur kurz nach einer Taste oder einem Klick (Controller zählen nicht).
   Der Wunsch wird gespeichert; beim nächsten Start schaltet die erste Taste bzw. der erste Klick zurück ins Vollbild. */
const FS_KEY = 'baalbarian.fullscreen';
const FullScreen = {
  pending: false,     // Anfrage läuft – weitere Umschaltungen bis dahin ignorieren
  autoTried: false,   // automatisches Wiederherstellen nur einmal je Sitzung
  autoAt: -1e9,       // Zeitpunkt des automatischen Versuchs (dieselbe Eingabe soll nicht gleich wieder umschalten)
  leaving: false,     // Seite wird verlassen: das Ende des Vollbilds nicht als Wunsch speichern

  el() { return document.fullscreenElement || document.webkitFullscreenElement || null; },
  available() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); },
  active() { return !!this.el(); },
  enter() {
    const root = document.documentElement;
    const req = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' })
      : root.webkitRequestFullscreen ? root.webkitRequestFullscreen() : Promise.reject(new Error('unsupported'));
    this.pending = true;
    setTimeout(() => { this.pending = false; }, 2000);   // falls der Browser nie antwortet
    return Promise.resolve(req)
      .then(() => {
        // ESC gehört dem Spiel (Pause); nur Chrome/Edge, sonst still weiter ohne
        if (navigator.keyboard && navigator.keyboard.lock) return navigator.keyboard.lock(['Escape']).catch(() => {});
      })
      .catch(() => { g.toast = { text: tr('toast.fsDenied'), t: 2.2 }; })
      .finally(() => { this.pending = false; });
  },
  exit() {
    if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
    const p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen();
    return Promise.resolve(p).catch(() => {});
  },
  toggle() {
    if (this.pending || performance.now() - this.autoAt < 500) return;
    if (!this.available()) { g.toast = { text: tr('toast.fsDenied'), t: 2.2 }; return; }
    if (this.active()) { Store.set(FS_KEY, false); this.exit(); }
    else { Store.set(FS_KEY, true); this.enter(); }
  },
  // erste Eingabe der Sitzung: gespeichertes Vollbild wiederherstellen (code = auslösende Taste)
  restore(code) {
    if (this.autoTried) return;
    this.autoTried = true;
    if (!Store.get(FS_KEY, false) || this.active() || !this.available()) return;
    if (code && Controls.codes('fullscreen').includes(code)) return;   // die Vollbildtaste schaltet ohnehin selbst
    this.autoAt = performance.now();
    this.enter();
  },
  changed() {
    resize();
    const on = this.active();
    if (!on) {
      if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
      if (!this.leaving && !document.hidden) Store.set(FS_KEY, false);   // z. B. ESC gehalten
      if (g.state === 'PLAYING' && !g.player.dead) setState('PAUSED');
    }
    Input.reset();
    g.toast = { text: on ? tr('toast.fsOn') : tr('toast.fsOff'), t: 1.4 };
  },
};
document.addEventListener('fullscreenchange', () => FullScreen.changed());
document.addEventListener('webkitfullscreenchange', () => FullScreen.changed());
window.addEventListener('pagehide', () => { FullScreen.leaving = true; });

// Bildgröße (fitScreen in js/config.js)
function resize() { Render.setScale(fitScreen(canvas)); }

Input.onAnyKey = (code) => { Sfx.init(); FullScreen.restore(code); };
Pad.onConnect = (name) => { g.toast = { text: tr('toast.padOn', { name: name || tr('mode.gamepad') }), t: 2.2 }; };
Pad.onDisconnect = () => {
  g.toast = { text: tr('toast.padOff'), t: 2.2 };
  if (g.bind.capturing) cancelCapture();
  if (g.state === 'PLAYING' && !g.player.dead) setState('PAUSED');
};
Input.onBlur = () => {
  if (g.bind.capturing) cancelCapture();
  if (g.state === 'PLAYING' && !g.player.dead) setState('PAUSED');
};

/* ---------- Start: ruft der Ladebildschirm (js/loader.js), sobald alles bereit ist und eine Taste gedrückt wurde (code) ---------- */
function bootGame(code) {
  Sfx.init();     // Musik schon im Intro – sofern der Browser Ton ohne Eingabe zulässt
  // ohne Ladebildschirm zuerst der Startbildschirm, der um den ersten Klick bittet (entfällt bei „Ton aus“ und ohne WebAudio)
  if (!code && Sfx.available() && !Sfx.running() && !Sfx.muted) g.state = 'WAKE';
  Input.reset();    // was beim Laden gedrückt wurde, überspringt nicht das Intro
  if (code) Input.pressed.add(code);   // Kürzel (Ton, Sprache, Vollbild …) wirken trotzdem, das Intro überhört die Taste
  window.addEventListener('resize', resize);
  resize();
  Updater.poll();   // gleich beim Start: vielleicht kam schon diese Seite aus dem Cache
  canvas.focus();
  last = performance.now();
  requestAnimationFrame(frame);
}
if (typeof Loader !== 'undefined') Loader.ready(bootGame);
else bootGame();
