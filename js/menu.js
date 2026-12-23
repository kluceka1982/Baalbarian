'use strict';

/* =========================================================
   Menüsystem: Hauptmenü, Optionen, Pause (mit Rückfrage), Game Over
   Ein Menü ist eine Liste von Einträgen:
     { id, label(), value?(), slider?() 0…1, act?(), adjust?(dir), setFrac?(f) }
   Bedienung: ↑↓ / W S / Rad wählen, ←→ Wert ändern, ENTER bestätigen, ESC zurück,
   Maus: Zeiger bewegen markiert, Linksklick wählt (Regler: Klick setzt den Wert).
   ========================================================= */

/* ---------- Trefferflächen ----------
   Render trägt beim Zeichnen jede anklickbare Fläche ein; die Logik liest die Flächen
   des zuletzt gezeichneten Bilds. kind trennt die Menüs, damit nach einem Zustandswechsel
   keine alten Flächen eines anderen Menüs greifen. */
const Hits = {
  list: [],
  clear() { this.list.length = 0; },
  add(kind, i, x, y, w, h, extra) { this.list.push({ kind, i, x, y, w, h, ...extra }); },
  // Fläche unter dem Zeiger (zuletzt gezeichnete liegt oben)
  at(kind) {
    const m = Input.mouse;
    if (!m.inside) return null;
    for (let k = this.list.length - 1; k >= 0; k--) {
      const h = this.list[k];
      if (h.kind === kind && m.x >= h.x && m.x < h.x + h.w && m.y >= h.y && m.y < h.y + h.h) return h;
    }
    return null;
  },
  // Zeiger wurde auf eine Fläche bewegt
  hover(kind) { return Input.mouse.moved ? this.at(kind) : null; },
  // Linksklick auf eine Fläche
  click(kind) { return Input.wasPressed(['Mouse0']) ? this.at(kind) : null; },
};

/* ---------- Schalter (auch als Kurztasten M / T / C) ---------- */
function toggleMute() {
  const m = Sfx.toggleMute();
  g.toast = { text: m ? tr('toast.soundOff') : tr('toast.soundOn'), t: 1.4 };
}

function toggleLang() {
  Lang.toggle();
  // laufende und wartende Banner in der neuen Sprache (Barks und Todeszeile merken sich ihre Schlüssel ohnehin)
  for (const b of g.banners) if (b.make) Object.assign(b, b.make());
  Sfx.select();
  g.toast = { text: tr('toast.lang'), t: 1.4 };
}

function toggleCrt() {
  g.crt = !g.crt;
  Store.set('baalbarian.crt', g.crt);
  Sfx.select();
  g.toast = { text: g.crt ? tr('toast.crtOn') : tr('toast.crtOff'), t: 1.4 };
}

// Grafikstufe (Gfx in js/config.js): voll → sparsam → klassisch; ohne WebGL bleibt es bei klassisch
function cycleGfx(dir = 1) {
  if (!Gl.available()) { Sfx.denied(); return; }
  const n = GFX_LEVELS.length, now = Gfx.set(GFX_LEVELS[(GFX_LEVELS.indexOf(Gfx.pick) + (dir < 0 ? -1 : 1) + n) % n]);
  Sfx.select();
  g.toast = { text: now ? tr('toast.gfx', { level: tr('gfx.' + Gfx.pick) }) : tr('toast.gfxRestart'), t: now ? 1.4 : 2.6 };
}

// Toast kommt erst mit fullscreenchange (FullScreen in js/game.js), damit er den echten Zustand zeigt
function toggleFullscreen() {
  Sfx.select();
  FullScreen.toggle();
}

function toggleRumble() {
  Pad.setRumble(!Pad.rumbleOn);
  Sfx.select();
  g.toast = { text: Pad.rumbleOn ? tr('toast.rumbleOn') : tr('toast.rumbleOff'), t: 1.4 };
}

function toggleControlMode(dir = 1) {
  Controls.toggleMode(dir < 0 ? -1 : 1);
  Sfx.select();
  g.toast = { text: tr('toast.mode', { mode: tr('mode.' + Controls.mode) }), t: 1.4 };
}

/* ---------- Bildschirme öffnen ---------- */
function openOptions(from) {
  if (from) g.optionsFrom = from;
  setState('OPTIONS');
}

function openControls(from) {
  g.controlsFrom = from;
  g.controlsPage = 0;
  setState('CONTROLS');
}

// Steuerungs-Tafel: Seite wechseln, am Ende geht es wieder von vorn los
const CONTROLS_PAGES = 3;
function controlsPageTo(i) {
  i = (i + CONTROLS_PAGES) % CONTROLS_PAGES;
  if (i === g.controlsPage) return;
  g.controlsPage = i;
  Sfx.select();
}

/* ---------- Chronik der Versionen (Klick auf die Versions-Plakette im Titel, Taste N) ----------
   Inhalt: changelog.entries in js/i18n.js; die Höhe der Liste trägt Render in g.changelogMax ein. */
function openChangelog() {
  Sfx.select();
  g.changelogTop = 0;
  g.changelogMax = 0;
  setState('CHANGELOG');
}

function updateChangelog(dt) {
  const link = Hits.click('changelogLinks');
  if ((link && link.id === 'back') || Input.wasPressed(KEYS.back) || Input.wasPressed(KEYS.start)
    || Input.wasPressed(KEYS.changelog) || Input.wasPressed(['Mouse2'])) {
    Sfx.select();
    setState('TITLE');
    return;
  }
  const max = g.changelogMax || 0, top = g.changelogTop || 0;
  // ←/→ (Pad: LB/RB): zur vorigen / nächsten Update-Überschrift (Positionen trägt Render in g.changelogGroups ein)
  const groups = g.changelogGroups || [];
  const goPrev = navPressed('Left') || Input.wasPressed(KEYS.groupPrev);
  const goNext = navPressed('Right') || Input.wasPressed(KEYS.groupNext);
  if (goPrev || goNext) {
    const to = goNext ? groups.find((y) => y > top + 1) : [...groups].reverse().find((y) => y < top - 1);
    const dest = to === undefined ? (goNext ? max : 0) : clamp(to, 0, max);
    if (dest !== top) { g.changelogTop = dest; Sfx.select(); }
    return;
  }
  // Bild↑/Bild↓ seitenweise, Pos1/Ende an Anfang und Ende
  const page = Math.max(64, (g.changelogPage || 200) - 40);
  if (Input.wasPressed(KEYS.listHome)) { g.changelogTop = 0; return; }
  if (Input.wasPressed(KEYS.listEnd)) { g.changelogTop = max; return; }
  let d = 0;
  if (Input.wasPressed(KEYS.pageUp)) d -= page;
  if (Input.wasPressed(KEYS.pageDown)) d += page;
  if (navPressed('Up')) d -= 32;
  if (navPressed('Down')) d += 32;
  if (Input.wasPressed(['WheelUp'])) d -= 64;
  if (Input.wasPressed(['WheelDown'])) d += 64;
  // gehaltene Pfeiltasten scrollen nach kurzer Verzögerung gleichmäßig weiter
  const held = (ids) => ids.some((k) => Input.down.has(k));
  const dir = held(KEYS.menuUp) ? -1 : held(KEYS.menuDown) ? 1 : 0;
  g.changelogHold = dir ? (g.changelogHold || 0) + dt : 0;
  if (!d && dir && g.changelogHold > 0.35) d = dir * 360 * dt;
  if (d) g.changelogTop = clamp((g.changelogTop || 0) + d, 0, g.changelogMax || 0);
}

// Arena für Titel und Barbarenwahl räumen (nach einem Lauf)
function clearArena() {
  g.player.reset();
  g.enemies = []; g.arrows = []; g.particles = []; g.texts = []; g.portals = []; g.rings = []; g.banners = []; g.hazards = [];
  g.coins = []; g.merchant = null; g.gate = null; g.boonChoices = null; g.boonT = 0; g.vowT = 0; g.vowPick = null; g.vow = null; g.vowAfter = false;
  g.boss = null; g.stage = 'wave'; g.credits = null; Arena.reset();
  g.event = null; g.event2 = null; g.incident = null; g.altar = null; g.wager = null; g.props = [];   // keine Nebel- oder Blutmond-Tönung hinter dem Titel
  g.shake = 0; g.hitstop = 0; g.hurtFlash = 0; g.deathT = 0;
  g.biome = 'ruins'; g.nextBiome = 'ruins'; g.emitT = [];
  g.cam.x = clamp(g.player.x - VIEW_W / 2, 0, ARENA_W - VIEW_W);
}

function toMainMenu() {
  Stats.flush();
  Deeds.runLeave();     // keine Ruhmestat-Plaketten mehr im Hauptmenü
  clearArena();
  g.menuSel.main = 0;
  setState('TITLE');
}

/* ---------- Menüs ---------- */
const onOff = (on) => tr(on ? 'opt.on' : 'opt.off');

function volumeItem(id, get, set, preview) {
  const change = (v) => {
    const before = get();
    set(clamp(v, 0, 1));
    if (get() !== before) { if (preview) Sfx.hit(); else Sfx.select(); }
  };
  return {
    id, label: () => tr('opt.' + id),
    slider: get,
    value: () => tr('opt.percent', { n: fmtInt(get() * 100) }),
    adjust: (d) => change(get() + d * 0.1),
    act: () => change(get() >= 1 ? 0 : get() + 0.1),       // ENTER: aufwärts, nach 100 % wieder 0
    setFrac: (f) => change(Math.round(f * 10) / 10),
  };
}

const MENUS = {
  /* Hauptmenü als Kacheln (drawTiles in js/render.js, Bedienung tileNav): row 0 = Modi, row 1 = Menüs.
     Modus-Reihe zuerst, damit Index 0 Fortsetzen bzw. die Blutarena ist. locked = noch nicht freigespielt
     oder kommt erst (soon): wählbar, aber nicht aktivierbar; lockKey nennt die Bedingung. */
  main: () => {
    // o darf desc überschreiben (Ruhmestaten: Fortschritt in der Zeile)
    const tile = (id, row, icon, act, o) => ({
      id, row, icon, act,
      label: () => tr('tile.' + id),
      desc: () => tr('tile.' + id + '.desc'),
      ...o,
    });
    return [
      // Runenstein mit freier Ladung (js/checkpoint.js): Lauf fortsetzen
      ...(Checkpoint.charge('arena') ? [tile('continue', 0, 'menuRunestone', () => { Sfx.select(); g.mode = 'arena'; Checkpoint.resume(Checkpoint.charge('arena')); })] : []),
      tile('arena', 0, 'menuArena', () => { Sfx.select(); g.mode = 'arena'; g.storyPending = true; setState('SELECT'); }),
      // Endloser Abstieg: versiegelt, bis Baal in der Blutarena einmal gestürzt ist (Buch der Gefallenen); die Zeile nennt den Rekord
      tile('endless', 0, 'menuEndless', openEndless, {
        locked: !endlessOpen(), lockKey: 'tile.locked.endless',
        desc: () => { const b = endlessBest(); return b.wave ? tr('tile.endless.best', { wave: fmtInt(b.wave), circle: roman(b.circle) }) : tr('tile.endless.desc'); },
      }),
      tile('scores', 1, 'menuHall', () => { Sfx.select(); g.newRank = -1; openScores('TITLE'); }),
      // Ruhmestaten (js/deeds.js): wie die Statistik erst nach dem ersten beendeten Lauf
      tile('deeds', 1, 'menuDeeds', () => openDeeds('TITLE'), {
        locked: !Stats.unlocked(), lockKey: 'tile.locked.deeds',
        desc: () => tr('tile.deeds.desc', { n: fmtInt(Deeds.shownCount()), of: fmtInt(Deeds.total()) }),
      }),
      // Meisterschaft (js/mastery.js): sobald ein Barbar Erfahrung hat
      tile('mastery', 1, 'menuMastery', openMasteryView, { locked: !(Mastery.any() || Mastery.test !== null), lockKey: 'tile.locked.mastery' }),
      // Statistik (js/stats.js): erst nach dem ersten beendeten Lauf
      tile('stats', 1, 'menuStats', openStats, { locked: !Stats.unlocked(), lockKey: 'tile.locked.stats' }),
      tile('options', 1, 'menuOptions', () => { Sfx.select(); g.menuSel.options = 0; openOptions('TITLE'); }),
    ];
  },

  options: () => {
    const toggle = (id, value, fn) => ({ id, label: () => tr('opt.' + id), value, act: fn, adjust: fn });
    return [
      volumeItem('music', () => Sfx.musicVol, (v) => Sfx.setMusicVol(v), false),
      volumeItem('sfx', () => Sfx.sfxVol, (v) => Sfx.setSfxVol(v), true),
      toggle('sound', () => onOff(!Sfx.muted), toggleMute),
      toggle('lang', () => tr('lang.name'), toggleLang),
      toggle('crt', () => onOff(g.crt), toggleCrt),
      { ...toggle('gfx', () => tr(Gl.available() ? 'gfx.' + Gfx.pick : 'gfx.none'), cycleGfx), dim: !Gl.available() },
      toggle('fullscreen', () => onOff(FullScreen.active()), toggleFullscreen),
      toggle('mode', () => tr('mode.' + Controls.mode), toggleControlMode),
      toggle('rumble', () => onOff(Pad.rumbleOn), toggleRumble),
      // Steuerung (Tasten und Taktik-Tipps): nur ansehen, zurück geht es in die Optionen
      { id: 'controls', label: () => tr('opt.controls'), act: () => { Sfx.select(); openControls('OPTIONS'); } },
      { id: 'bindings', label: () => tr('opt.bindings'), act: () => { Sfx.select(); openBindings('OPTIONS'); } },
      // Fortschritt zurücksetzen: nur aus dem Hauptmenü, nie mitten im Lauf
      ...(g.optionsFrom === 'TITLE' ? [{ id: 'reset', label: () => tr('opt.reset'), act: openReset }] : []),
      { id: 'back', label: () => tr('menu.back'), act: closeOptions },
    ];
  },

  // Fortschritt zurücksetzen (aus den Optionen): Sicherung, dann je Teil eine Rückfrage
  reset: () => {
    const wipe = (id, kind, empty) => ({
      id, dim: empty, label: () => tr('reset.' + id),
      act: () => {
        if (empty) { Sfx.denied(); g.toast = { text: tr('toast.reset.empty'), t: 1.8 }; return; }
        Sfx.select(); g.confirm = kind; g.menuSel.confirm = 0;
      },
    });
    const noStats = Stats.empty(), noScores = !Scores.list.length && !Scores.endless.list.length && !g.highscore;
    const noMastery = !Mastery.any();
    const noDeeds = !Deeds.any();
    const noProgress = !g.trueEnd && !ngUnlocked() && !Checkpoint.load('arena') && !Checkpoint.load('endless') && !Store.get('baalbarian.goldHint', false) && noMastery && noDeeds;
    return [
      { id: 'export', label: () => tr('reset.export'), act: () => { Sfx.select(); Scores.exportFile(); g.toast = { text: tr('toast.exported'), t: 1.8 }; } },
      wipe('stats', 'resetStats', noStats),
      wipe('scores', 'resetScores', noScores),
      wipe('mastery', 'resetMastery', noMastery),
      wipe('deeds', 'resetDeeds', noDeeds),
      wipe('all', 'resetAll', noStats && noScores && noProgress),
      { id: 'back', label: () => tr('menu.back'), act: closeReset },
    ];
  },

  pause: () => [
    { id: 'resume', label: () => tr('menu.resume'), act: () => { Sfx.select(); setState('PLAYING'); } },
    { id: 'status', label: () => tr('menu.status'), act: openStatus },
    { id: 'deeds', label: () => tr('menu.deeds'), act: () => openDeeds('PAUSED') },
    { id: 'controls', label: () => tr('menu.controls'), act: () => { Sfx.select(); openControls('PAUSED'); } },
    { id: 'options', label: () => tr('menu.options'), act: () => { Sfx.select(); g.menuSel.options = 0; openOptions('PAUSED'); } },
    // Developer-Modus (nur mit ?dev=1, js/dev.js) – so auch mit dem Controller erreichbar
    ...(Dev.on ? [{ id: 'dev', label: () => tr('menu.dev'), act: () => Dev.open() }] : []),
    // nach einem Boss (Händler und Tor in der Arena): Speichern & Beenden – je Runenstein einmal
    ...(g.gate && !g.practice ? [Checkpoint.quitFree(g.runId)
      ? { id: 'saveQuit', label: () => tr('menu.saveQuit'), act: () => { Sfx.select(); g.confirm = 'saveQuit'; g.menuSel.confirm = 0; } }
      : { id: 'saveQuit', dim: true, label: () => tr('menu.saveQuitUsed'), act: () => { Sfx.denied(); g.toast = { text: tr('toast.saveQuitUsed'), t: 2.4 }; } }] : []),
    { id: 'giveUp', label: () => tr('menu.giveUp'), act: () => { Sfx.select(); g.confirm = 'giveUp'; g.menuSel.confirm = 0; } },
  ],

  // Rückfrage „Lauf aufgeben?“ bzw. „Speichern & Beenden?“ bzw. „… löschen?“ – Nein ist vorgewählt
  confirm: () => {
    const wipe = RESET_KIND[g.confirm];
    if (wipe) return [
      { id: 'no', label: () => tr('reset.no'), act: () => { Sfx.select(); g.confirm = null; } },
      { id: 'yes', label: () => tr('reset.yes'), act: () => doReset(wipe) },
    ];
    const save = g.confirm === 'saveQuit';
    return [
      { id: 'no', label: () => tr(save ? 'menu.saveNo' : 'menu.no'), act: () => { Sfx.select(); g.confirm = null; } },
      { id: 'yes', label: () => tr(save ? 'menu.saveYes' : 'menu.yes'), act: save ? saveAndQuit : giveUp },
    ];
  },

  // Startstufe nach der Barbarenwahl: Normal und jede freigeschaltete NG+-Stufe
  tier: () => tierList().map((n) => ({
    id: 'tier' + n, tier: n,
    label: () => (n === 0 ? tr('diff.0') : tr('hud.ng', { n: fmtInt(n), diff: tr('diff.' + n) })),
    act: () => chooseTier(n),
  })),

  // „Erneut kämpfen“ beginnt wieder in der Stufe, in der der Barbar fiel (sofern dort ein Stand gespeichert ist);
  // im Endlosen Abstieg „Erneut absteigen“ (wieder in Kreis I)
  over: () => [
    // Runenstein dieses Laufs mit freier Tod-Ladung: dort weiterkämpfen
    ...(Checkpoint.deathFor(g.runId) ? [{ id: 'runestone', label: () => tr('menu.runestone', { n: fmtInt(checkpointWave(Checkpoint.deathFor(g.runId))) }), act: () => { Sfx.select(); Checkpoint.resume('death'); } }] : []),
    { id: 'retry', label: () => (isEndless() ? tr('menu.retryEndless') : retryTier() > 0 ? tr('menu.retryNg', { n: fmtInt(retryTier()) }) : tr('menu.retry')), act: () => { Sfx.select(); resetRun(retryTier()); } },
    { id: 'hero', label: () => tr('menu.changeHero'), act: () => { Sfx.select(); clearArena(); setState('SELECT'); } },
    { id: 'scores', label: () => tr('menu.scores'), act: () => { Sfx.select(); openScores('GAME_OVER'); } },
    { id: 'main', label: () => tr('menu.mainMenu'), act: () => { Sfx.select(); toMainMenu(); } },
  ],

  // nach dem Abspann: New Game+ (bis NG+2) oder Hauptmenü – wer ins Hauptmenü geht, beendet den Lauf
  victory: () => {
    const items = [];
    if (g.ng < NG_MAX) items.push({ id: 'ngplus', label: () => tr('menu.ngPlus', { n: fmtInt(g.ng + 1), diff: tr('diff.' + (g.ng + 1)) }), act: () => { Sfx.select(); startNewGamePlus(); } });
    items.push({ id: 'scores', label: () => tr('menu.scores'), act: () => { Sfx.select(); openScores('VICTORY'); } });
    items.push({ id: 'main', label: () => tr('menu.mainMenu'), act: () => { Sfx.select(); toMainMenu(); } });
    return items;
  },

  // Endloser Abstieg mit Runenstein: fortsetzen (Kreis, Welle, Punkte) oder neu beginnen (der Runenstein bleibt liegen)
  descent: () => {
    const s = Checkpoint.charge('endless') ? Checkpoint.load('endless') : null;
    return [
      ...(s ? [{ id: 'continue', label: () => tr('descent.continue', { circle: roman(s.circle), wave: fmtInt(checkpointWave(s)), score: fmtInt(s.score) }),
        act: () => { Sfx.select(); g.mode = 'endless'; Checkpoint.resume(Checkpoint.charge('endless')); } }] : []),
      { id: 'new', label: () => tr('descent.new'), act: () => { Sfx.select(); g.mode = 'endless'; g.storyPending = false; setState('SELECT'); } },
      { id: 'back', label: () => tr('menu.back'), act: () => { Sfx.select(); setState('TITLE'); } },
    ];
  },

  // wahres Ende (nach Baal in NG+2): Thron besteigen oder zerschlagen
  ending: () => [
    { id: 'throne', label: () => tr('ending.throne'), act: () => chooseEnding('throne') },
    { id: 'shatter', label: () => tr('ending.shatter'), act: () => chooseEnding('shatter') },
  ],
};

// Stufe für „Erneut kämpfen“: die NG+-Stufe des Todes, wenn sie als Startpunkt gespeichert ist (Testläufe nie)
const retryTier = () => (!g.practice && !isEndless() && g.ng > 0 && loadNgStart(g.ng) ? g.ng : 0);

/* ---------- Endloser Abstieg (Kachel im Hauptmenü) ---------- */
// offen, sobald Baal in der Blutarena einmal gestürzt ist (auf egal welcher Stufe; Testläufe zählen dort nie)
// – oder solange es Spuren eines Abstiegs gibt (Runenstein, Tafel, Rekord), etwa nach „Statistik zurücksetzen“
const endlessOpen = () => Stats.data.baal.some((n) => n > 0) || !!Checkpoint.load('endless') || Scores.endless.list.length > 0 || endlessBest().wave > 0;
// persönlicher Rekord des Abstiegs: { wave, circle } (durchgehende Welle)
const ENDLESS_BEST_KEY = 'baalbarian.endless.best';
const endlessBest = () => { const b = Store.get(ENDLESS_BEST_KEY, null); return b && b.wave > 0 ? { wave: b.wave | 0, circle: Math.max(1, b.circle | 0) } : { wave: 0, circle: 1 }; };
function openEndless() {
  Sfx.select();
  g.mode = 'endless';
  g.storyPending = false;
  setState(Checkpoint.charge('endless') ? 'DESCENT' : 'SELECT');   // Runenstein bereit: erst die Wahl
}

function closeOptions() {
  Sfx.select();
  setState(g.optionsFrom);
}

/* ---------- Fortschritt zurücksetzen (Optionen, nur aus dem Hauptmenü) ----------
   Einstellungen (Lautstärke, Sprache, Belegung, Röhre, gewählter Barbar, letzter Name) bleiben. */
const RESET_KIND = { resetStats: 'stats', resetScores: 'scores', resetMastery: 'mastery', resetDeeds: 'deeds', resetAll: 'all' };

function openReset() {
  Sfx.select();
  g.confirm = null;
  g.menuSel.reset = 0;
  setState('RESET');
}

function closeReset() {
  Sfx.select();
  g.confirm = null;
  setState('OPTIONS');
}

function doReset(kind) {
  if (kind === 'all') {
    // zuerst das wahre Ende, damit Stats.reset es nicht wieder mitzählt
    for (const key of ['baalbarian.trueEnd', NG_START_KEY, 'baalbarian.startTier', CHECKPOINT_KEY, CHECKPOINT_ENDLESS_KEY, ENDLESS_BEST_KEY, 'baalbarian.goldHint']) Store.remove(key);
    g.trueEnd = null;
    g.startTier = 0;
  }
  if (kind === 'scores' || kind === 'all') {
    Scores.clear();
    // auch den alten Einzel-Rekord: sonst baut die Migration in js/highscores.js ihn beim nächsten Laden neu
    Store.remove('baalbarian.highscore');
    Store.remove('baalbarian.bestwave');
    Store.remove(ENDLESS_BEST_KEY);   // Rekord des Endlosen Abstiegs (Zeile der Kachel)
    g.highscore = 0; g.bestWave = 0; g.newRank = -1;
  }
  if (kind === 'stats' || kind === 'all') Stats.reset();
  if (kind === 'mastery' || kind === 'all') Mastery.reset();   // Grade aller Barbaren; die Palette „Gezeichnet“ fällt auf Normal
  // Ruhmestaten (nach der Statistik: Zähler-Taten kommen aus der verbliebenen Statistik als „nachträglich“ zurück)
  if (kind === 'deeds' || kind === 'all') Deeds.reset();
  g.confirm = null;
  g.menuSel.main = 0;          // „Fortsetzen“ kann aus dem Hauptmenü verschwinden
  Sfx.toll();                  // Totenglocke: es ist vorbei
  g.toast = { text: tr('toast.reset.' + kind), t: 2.2 };
}

function updateReset() {
  if (g.confirm) {
    // ESC heißt Nein
    if (menuNav('confirm', MENUS.confirm()) === 'back') { Sfx.select(); g.confirm = null; }
  } else if (menuNav('reset', MENUS.reset()) === 'back') closeReset();
}

// Der Lauf endet wie ein Tod: Zeitlupe, dann Game Over mit Wertung und Ruhmeshalle
function giveUp() {
  g.confirm = null;
  g.gaveUp = true;      // Statistik: aufgegeben statt gefallen
  setState('PLAYING');
  playerDie(g);
}

/* ---------- Menünavigation ----------
   Pfeiltasten (fest) und die Tastatur-Codes der Bewegungsaktionen: wer die Bewegung umlegt,
   navigiert die Menüs mit denselben Tasten. Controller: Steuerkreuz und Stick (fest in KEYS).
   dir: 'Up' | 'Down' | 'Left' | 'Right' */
const NAV_ACTION = { Up: 'up', Down: 'down', Left: 'left', Right: 'right' };
function navPressed(dir) {
  return Input.wasPressed(KEYS['menu' + dir]) || Controls.pressedKeyboard(NAV_ACTION[dir]);
}

/* ---------- Bedienung einer Liste ----------
   Gibt 'back' zurück, wenn ESC gedrückt wurde (der Aufrufer entscheidet, wohin). */
function menuNav(kind, items) {
  const n = items.length;
  let sel = clamp(g.menuSel[kind] || 0, 0, n - 1);
  const pick = (i) => { if (i !== sel) { sel = i; Sfx.select(); } };

  const hov = Hits.hover(kind);
  if (hov) pick(hov.i);
  if (navPressed('Up') || Input.wasPressed(['WheelUp'])) pick((sel + n - 1) % n);
  else if (navPressed('Down') || Input.wasPressed(['WheelDown'])) pick((sel + 1) % n);
  g.menuSel[kind] = sel;

  const it = items[sel];
  const click = Hits.click(kind);
  if (click) {
    pick(click.i);
    g.menuSel[kind] = sel;
    const ci = items[click.i];
    if (ci.setFrac && click.bw) {
      // Klick auf den Regler setzt den Wert, auf ◀ / ▶ (bzw. die Prozentzahl) einen Schritt;
      // ein Klick auf die Beschriftung ändert nichts
      const f = (Input.mouse.x - click.bx) / click.bw;
      if (f < -0.3 || f > 1.95) return null;
      if (f < -0.02) ci.adjust(-1);
      else if (f > 1.02) ci.adjust(1);
      else ci.setFrac(f);
    } else if (ci.act) ci.act();
    return null;
  }
  // Regler ziehen: Maustaste über der Leiste gehalten
  const drag = Input.down.has('Mouse0') && Input.mouse.moved ? Hits.at(kind) : null;
  if (drag && drag.bw && items[drag.i].setFrac) {
    const f = (Input.mouse.x - drag.bx) / drag.bw;
    if (f >= -0.1 && f <= 1.1) items[drag.i].setFrac(clamp(f, 0, 1));
    return null;
  }

  if (it.adjust && navPressed('Left')) it.adjust(-1);
  else if (it.adjust && navPressed('Right')) it.adjust(1);
  else if (Input.wasPressed(KEYS.start) && it.act) it.act();
  else if (Input.wasPressed(KEYS.back)) return 'back';
  return null;
}

/* ---------- Bedienung des Kachelmenüs (Hauptmenü, MENUS.main) ----------
   ←→ innerhalb der Reihe (umlaufend), ↑↓ wechselt die Reihe und übernimmt die Spalte anteilig
   (die Reihen sind verschieden lang), Mausrad = vorige / nächste Kachel. Gesperrte Kacheln lassen
   sich wählen (die Beschreibung nennt die Bedingung), aber nicht bestätigen. Rückgabe wie menuNav. */
function tileNav(kind, items) {
  const n = items.length;
  let sel = clamp(g.menuSel[kind] || 0, 0, n - 1);
  const pick = (i) => { if (i !== sel) { sel = i; Sfx.select(); } };
  const rows = [...new Set(items.map((it) => it.row))];
  const inRow = (r) => items.map((it, i) => (it.row === r ? i : -1)).filter((i) => i >= 0);

  const hov = Hits.hover(kind);
  if (hov) pick(hov.i);
  const row = inRow(items[sel].row), col = row.indexOf(sel);
  const up = navPressed('Up'), down = navPressed('Down');
  if (navPressed('Left')) pick(row[(col + row.length - 1) % row.length]);
  else if (navPressed('Right')) pick(row[(col + 1) % row.length]);
  else if (up || down) {
    const ri = rows.indexOf(items[sel].row);
    const to = inRow(rows[(ri + (up ? rows.length - 1 : 1)) % rows.length]);
    // Kachel, deren Mitte der bisherigen am nächsten liegt (bei Gleichstand die linke)
    pick(to[clamp(Math.round((col + 0.5) * to.length / row.length - 0.501), 0, to.length - 1)]);
  } else if (Input.wasPressed(['WheelUp'])) pick((sel + n - 1) % n);
  else if (Input.wasPressed(['WheelDown'])) pick((sel + 1) % n);
  g.menuSel[kind] = sel;

  const click = Hits.click(kind);
  if (click) { pick(click.i); g.menuSel[kind] = sel; }
  if (click || Input.wasPressed(KEYS.start)) {
    const it = items[sel];
    if (it.locked) { Sfx.denied(); g.toast = { text: tr('toast.tileLocked'), t: 1.6 }; }
    else if (it.act) it.act();
    return null;
  }
  if (Input.wasPressed(KEYS.back)) return 'back';
  return null;
}
