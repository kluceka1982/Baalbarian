'use strict';

/* =========================================================
   Sprachen / Languages: Deutsch & English
   Jeder für Spieler sichtbare Text steht hier – immer in BEIDEN
   Sprachen pflegen. Every player-visible string lives here –
   always add keys to BOTH languages.
   Platzhalter / placeholders: {name} → tr(key, { name: … })
   ========================================================= */

const I18N = {
  de: {
    'meta.label': 'Baalbarian – Spielfläche',
    'lang.name': 'Deutsch',

    // Titel
    'title.tagline': 'Halte stand gegen die Horden der Nacht',
    'title.start': 'ENTER – Kampf beginnen',
    'title.record': 'Rekord: {score} Punkte · beste Welle {wave}',
    'title.soundOn': 'M – Ton einschalten',
    'title.soundOff': 'M – Ton aus',
    'title.lang': 'T – English',
    'title.crtOn': 'C – Röhrenbild an',
    'title.crtOff': 'C – Röhrenbild aus',
    'title.version': 'v{v}',

    // Toasts
    'toast.soundOff': 'Ton aus (M)',
    'toast.soundOn': 'Ton an (M)',
    'toast.lang': 'Sprache: Deutsch (T)',
    'toast.crtOn': 'Röhrenbild an (C)',
    'toast.crtOff': 'Röhrenbild aus (C)',
    'toast.exported': 'Ruhmeshalle exportiert',
    'toast.imported': '{n} Helden in die Ruhmeshalle aufgenommen',
    'toast.importedOne': 'Ein Held in die Ruhmeshalle aufgenommen',
    'toast.importNone': 'Keine neuen Helden in der Datei',
    'toast.importError': 'Die Datei ist unlesbar',

    // Wellen
    'wave.title': 'WELLE {n}',
    'wave.cleared': 'WELLE {n} ÜBERSTANDEN',
    'wave.flawless': 'Makellos!  +500 Punkte',
    'wave.rest': 'Atempause – deine Wunden schließen sich',
    'wave.heal': '+{n} Leben',
    'hint.1': 'Ghule wittern Blut – J: Hieb · K: Tritt · L: Blocken',
    'hint.2': 'Schildkultisten – ein Tritt (K) bricht ihre Deckung',
    'hint.4': 'Skelettschützen – ducke dich (S) oder blocke (L)',
    'hint.5': 'Elite-Welle – ein Champion der Brut erscheint',
    'hint.6': 'Die Brut erwacht – blocke ihren schweren Hieb',
    'hint.9': 'Rot leuchtende Hiebe sind unblockbar – weiche aus!',
    'hint.elite': 'Elite-Welle – ein Champion erscheint',
    'hint.lines': [
      'Die Nacht wird dunkler …',
      'Sie kommen in größerer Zahl',
      'Halte stand, Barbar',
      'Blut für den roten Mond',
      'Kein Rückzug. Keine Gnade.',
    ],

    // Gegner (derzeit nicht angezeigt / currently not displayed)
    'enemy.ghoul': 'Ghul',
    'enemy.cultist': 'Kultist',
    'enemy.archer': 'Skelettschütze',
    'enemy.brute': 'Brut',

    // Kampf-Texte
    'fx.noEnergy': 'Energie fehlt',
    'fx.whirlReady': 'WIRBEL BEREIT!',
    'fx.multiKill': 'MEHRFACH-KILL +200',
    'fx.blockedKick': 'GEBLOCKT – TRITT (K)!',
    'fx.shieldBroken': 'SCHILD GEBROCHEN',
    'fx.championSlain': 'CHAMPION BEZWUNGEN',
    'fx.perfect': 'PERFEKT!',
    'fx.block': 'BLOCK  −{n}',
    'fx.noStamina': 'Zu erschöpft',
    'fx.dodged': 'AUSGEWICHEN',
    'fx.guardBreak': 'DECKUNG GEBROCHEN',

    // HUD
    'hud.health': 'LEBEN',
    'hud.energy': 'ENERGIE',
    'hud.stamina': 'AUSDAUER',
    'hud.whirl': 'LEERTASTE – SCHWERTWIRBEL!',
    'hud.combo': 'COMBO ×{m}',
    'hud.hits': '{n} Treffer in Folge',
    'hud.record': 'REKORD {score}',
    'hud.left': '{n} Gegner verbleibend',
    'hud.waveDone': 'Welle geschafft',
    'hud.champion': 'CHAMPION',

    // Tasten & Steuerung
    'key.space': 'Leertaste',
    'key.shift': 'Umschalt',
    'strip': [
      [['A', 'D'], 'Laufen'], [['W'], 'Springen'], [['S'], 'Ducken'],
      [['J'], 'Hieb'], [['K'], 'Tritt'], [['L'], 'Block'], [['{shift}'], 'Rolle'],
      [['{space}'], 'Wirbel'],
      [['P'], 'Pause'], [['H'], 'Hilfe'],
    ],
    'controls.rows': [
      [['A', 'D'], 'Laufen', ''],
      [['W'], 'Springen', ''],
      [['S'], 'Ducken', 'Pfeile fliegen über dich hinweg'],
      [['J'], 'Schwerthieb', 'hoher Schaden, etwas langsam'],
      [['K'], 'Tritt', 'schnell, stößt weit zurück, bricht Schilde'],
      [['L'], 'Blocken (halten)', 'Treffer kosten Ausdauer · knapp: PERFEKT'],
      [['{shift}'], 'Ausweichrolle', 'kurz unverwundbar, kostet Ausdauer'],
      [['{space}'], 'Schwertwirbel', 'bei voller Energie – trifft alle'],
      [['P'], 'Pause', 'M: Ton · H: Tastenleiste · T: Sprache · C: Röhre'],
    ],
    'controls.title': 'STEUERUNG',
    'controls.survival': 'ÜBERLEBEN',
    'controls.tips': [
      'Weißes „!“ über einem Gegner: Angriff kommt – blocken oder wegrollen. Beides kostet Ausdauer.',
      'Rotes „!!“: unblockbar – roll dich hindurch (Umschalt) oder geh auf Abstand.',
      'Treffer, Kills und perfekte Blocks laden die Energie.',
      'Triff, ohne getroffen zu werden: Combo bis ×4 Punkte.',
      'Jede überstandene Welle heilt 15 % Leben.',
    ],
    'controls.start': 'ENTER – In den Kampf',

    // Pause & Game Over
    'pause.title': 'PAUSE',
    'pause.resume': 'P / ESC / ENTER – weiter',
    'over.title': 'DU BIST GEFALLEN',
    'over.score': 'PUNKTE',
    'over.newRecord': 'NEUER REKORD!',
    'over.record': 'Rekord: {score}',
    'over.stats': 'Welle {wave}  ·  {kills} Gegner bezwungen  ·  beste Combo ×{combo}  ·  {perfect} perfekte Blocks',
    'over.retry': 'ENTER – Erneut kämpfen',
    'over.qualified': 'Platz {rank} in der Ruhmeshalle!',
    'over.nameHint': 'Nenne deinen Namen  ·  ENTER – in Stein meißeln  ·  ESC – verzichten',

    // Ruhmeshalle
    'scores.open': 'R – Ruhmeshalle',
    'scores.title': 'RUHMESHALLE',
    'scores.col.rank': '#',
    'scores.col.name': 'Name',
    'scores.col.score': 'Punkte',
    'scores.col.wave': 'Welle',
    'scores.col.date': 'Datum',
    'scores.anon': 'Namenloser',
    'scores.empty': 'Noch hat niemand der Nacht getrotzt.',
    'scores.back': 'ENTER – Zurück',
    'scores.keys': 'E – Exportieren  ·  I – Importieren  ·  ESC – Titel',
  },

  en: {
    'meta.label': 'Baalbarian – game area',
    'lang.name': 'English',

    'title.tagline': 'Hold the line against the hordes of the night',
    'title.start': 'ENTER – Begin the battle',
    'title.record': 'High score: {score} points · best wave {wave}',
    'title.soundOn': 'M – Sound on',
    'title.soundOff': 'M – Mute',
    'title.lang': 'T – Deutsch',
    'title.crtOn': 'C – CRT filter on',
    'title.crtOff': 'C – CRT filter off',
    'title.version': 'v{v}',

    'toast.soundOff': 'Sound off (M)',
    'toast.soundOn': 'Sound on (M)',
    'toast.lang': 'Language: English (T)',
    'toast.crtOn': 'CRT filter on (C)',
    'toast.crtOff': 'CRT filter off (C)',
    'toast.exported': 'Hall of Legends exported',
    'toast.imported': '{n} heroes added to the Hall of Legends',
    'toast.importedOne': 'One hero added to the Hall of Legends',
    'toast.importNone': 'No new heroes in that file',
    'toast.importError': 'That file cannot be read',

    'wave.title': 'WAVE {n}',
    'wave.cleared': 'WAVE {n} SURVIVED',
    'wave.flawless': 'Flawless!  +500 points',
    'wave.rest': 'A moment’s rest – your wounds close',
    'wave.heal': '+{n} health',
    'hint.1': 'Ghouls smell blood – J: Slash · K: Kick · L: Block',
    'hint.2': 'Shield cultists – a kick (K) breaks their guard',
    'hint.4': 'Skeleton archers – duck (S) or block (L)',
    'hint.5': 'Elite wave – a champion of the Brood appears',
    'hint.6': 'The Brood awakens – block its heavy blow',
    'hint.9': 'Red-glowing blows are unblockable – dodge!',
    'hint.elite': 'Elite wave – a champion appears',
    'hint.lines': [
      'The night grows darker …',
      'They come in greater numbers',
      'Hold the line, barbarian',
      'Blood for the red moon',
      'No retreat. No mercy.',
    ],

    'enemy.ghoul': 'Ghoul',
    'enemy.cultist': 'Cultist',
    'enemy.archer': 'Skeleton Archer',
    'enemy.brute': 'Brood',

    'fx.noEnergy': 'Not enough energy',
    'fx.whirlReady': 'WHIRL READY!',
    'fx.multiKill': 'MULTI-KILL +200',
    'fx.blockedKick': 'BLOCKED – KICK (K)!',
    'fx.shieldBroken': 'SHIELD BROKEN',
    'fx.championSlain': 'CHAMPION SLAIN',
    'fx.perfect': 'PERFECT!',
    'fx.block': 'BLOCK  −{n}',
    'fx.noStamina': 'Too exhausted',
    'fx.dodged': 'EVADED',
    'fx.guardBreak': 'GUARD BROKEN',

    'hud.health': 'HEALTH',
    'hud.energy': 'ENERGY',
    'hud.stamina': 'STAMINA',
    'hud.whirl': 'SPACE – SWORD WHIRL!',
    'hud.combo': 'COMBO ×{m}',
    'hud.hits': '{n} hits in a row',
    'hud.record': 'HIGH SCORE {score}',
    'hud.left': '{n} enemies left',
    'hud.waveDone': 'Wave cleared',
    'hud.champion': 'CHAMPION',

    'key.space': 'Space',
    'key.shift': 'Shift',
    'strip': [
      [['A', 'D'], 'Move'], [['W'], 'Jump'], [['S'], 'Duck'],
      [['J'], 'Slash'], [['K'], 'Kick'], [['L'], 'Block'], [['{shift}'], 'Roll'],
      [['{space}'], 'Whirl'],
      [['P'], 'Pause'], [['H'], 'Help'],
    ],
    'controls.rows': [
      [['A', 'D'], 'Move', ''],
      [['W'], 'Jump', ''],
      [['S'], 'Duck', 'arrows fly over you'],
      [['J'], 'Sword slash', 'high damage, a bit slow'],
      [['K'], 'Kick', 'fast, knocks far back, breaks shields'],
      [['L'], 'Block (hold)', 'each hit costs stamina · just in time: PERFECT'],
      [['{shift}'], 'Dodge roll', 'brief invulnerability, costs stamina'],
      [['{space}'], 'Sword whirl', 'at full energy – hits everyone'],
      [['P'], 'Pause', 'M: Sound · H: Key bar · T: Language · C: CRT'],
    ],
    'controls.title': 'CONTROLS',
    'controls.survival': 'SURVIVAL',
    'controls.tips': [
      'White “!” above an enemy: an attack is coming – block or roll away. Both cost stamina.',
      'Red “!!”: unblockable – roll through it (Shift) or back off.',
      'Hits, kills and perfect blocks charge your energy.',
      'Strike without getting hit: combo up to ×4 points.',
      'Every wave you survive heals 15% of your health.',
    ],
    'controls.start': 'ENTER – Into battle',

    'pause.title': 'PAUSE',
    'pause.resume': 'P / ESC / ENTER – resume',
    'over.title': 'YOU HAVE FALLEN',
    'over.score': 'SCORE',
    'over.newRecord': 'NEW HIGH SCORE!',
    'over.record': 'High score: {score}',
    'over.stats': 'Wave {wave}  ·  {kills} enemies slain  ·  best combo ×{combo}  ·  {perfect} perfect blocks',
    'over.retry': 'ENTER – Fight again',
    'over.qualified': 'Rank {rank} in the Hall of Legends!',
    'over.nameHint': 'Speak your name  ·  ENTER – carve it in stone  ·  ESC – remain unnamed',

    'scores.open': 'R – Hall of Legends',
    'scores.title': 'HALL OF LEGENDS',
    'scores.col.rank': '#',
    'scores.col.name': 'Name',
    'scores.col.score': 'Score',
    'scores.col.wave': 'Wave',
    'scores.col.date': 'Date',
    'scores.anon': 'Nameless',
    'scores.empty': 'None have yet defied the night.',
    'scores.back': 'ENTER – Back',
    'scores.keys': 'E – Export  ·  I – Import  ·  ESC – Title',
  },
};

const LANGS = ['de', 'en'];
const LOCALES = { de: 'de-DE', en: 'en-US' };

const Lang = {
  current: 'de',
  get locale() { return LOCALES[this.current]; },
  set(code, persist = true) {
    if (!I18N[code]) return;
    this.current = code;
    if (persist) Store.set('baalbarian.lang', code);
    document.documentElement.lang = code;
    const cv = document.getElementById('game');
    if (cv) cv.setAttribute('aria-label', tr('meta.label'));
  },
  toggle() {
    this.set(LANGS[(LANGS.indexOf(this.current) + 1) % LANGS.length]);
    return this.current;
  },
};

const _warned = new Set();
function tr(key, params) {
  let v = I18N[Lang.current][key];
  if (v === undefined) {
    if (!_warned.has(key)) { _warned.add(key); console.warn(`[i18n] missing key "${key}" for "${Lang.current}"`); }
    v = I18N.de[key] !== undefined ? I18N.de[key] : key;
  }
  if (params && typeof v === 'string') v = v.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));
  return v;
}

const fmtInt = (n) => Math.round(n).toLocaleString(Lang.locale);
const fmtDec1 = (n) => n.toLocaleString(Lang.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString(Lang.locale, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–');

// Konsistenz-Check: beide Sprachen müssen dieselben Schlüssel haben
(function () {
  for (const a of LANGS) for (const b of LANGS) {
    if (a === b) continue;
    for (const k of Object.keys(I18N[a])) {
      if (!(k in I18N[b])) console.warn(`[i18n] key "${k}" exists in "${a}" but is missing in "${b}"`);
    }
  }
  const saved = Store.get('baalbarian.lang', null);
  const nav = (navigator.language || '').toLowerCase();
  if (I18N[saved]) Lang.set(saved);
  else Lang.set(nav.startsWith('de') ? 'de' : 'en', false);   // Browsersprache, bis der Spieler wählt
})();
