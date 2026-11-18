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
    'title.bindings': 'B – Tastenbelegung',
    'title.mode': 'Steuerung: {mode}',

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
    'toast.mode': 'Steuerung: {mode}',
    'toast.bindReset': 'Standardbelegung wiederhergestellt ({mode})',
    'toast.bindReserved': 'Diese Taste ist den Menüs vorbehalten',
    'toast.bindNoMouse': 'Maustasten nur im Modus Tastatur + Maus',
    'toast.bindWheelHold': 'Das Mausrad lässt sich nicht halten – wähle eine Taste',

    // Wellen
    'wave.title': 'WELLE {n}',
    'wave.cleared': 'WELLE {n} ÜBERSTANDEN',
    'wave.flawless': 'Makellos!  +500 Punkte',
    'wave.rest': 'Atempause – deine Wunden schließen sich',
    'wave.heal': '+{n} Leben',
    'hint.1': 'Ghule wittern Blut – {@slash}: Hieb · {@kick}: Tritt · {@block}: Blocken',
    'hint.2': 'Schildkultisten – ein Tritt ({@kick}) bricht ihre Deckung',
    'hint.3': 'Skelettschützen – ducke dich ({@down}) oder blocke ({@block})',
    'hint.4': 'Die Brut erwacht – blocke ihren schweren Hieb',
    'hint.9': 'Rot leuchtende Hiebe sind unblockbar – weiche aus!',
    'hint.champion.ruins': 'Elite-Welle – ein Champion der Brut erscheint',
    'hint.forest.1': 'Werwölfe und Geweihjäger – ein Tritt ({@kick}) bricht den Rindenschild',
    'hint.forest.2': 'Riesenspinnen speien Gift – ducke dich ({@down})',
    'hint.forest.3': 'Die Moderhünen erwachen – ihre Keule zermalmt Knochen',
    'hint.champion.forest': 'Elite-Welle – ein uralter Moderhüne erhebt sich',
    'hint.swamp.1': 'Moorleichen und Echsenkrieger – tritt ({@kick}) gegen den Panzerschild',
    'hint.swamp.2': 'Sumpfhexen schleudern Giftkugeln – ducke dich ({@down})',
    'hint.swamp.3': 'Moortrolle kriechen aus dem Schlamm',
    'hint.champion.swamp': 'Elite-Welle – der Herr des Moores naht',
    'hint.cave.1': 'Schwarzgoblins und Ork-Schildwachen – tritt ({@kick}) ihre Deckung ein',
    'hint.cave.2': 'Goblin-Speerwerfer – ducke dich ({@down}) oder blocke ({@block})',
    'hint.cave.3': 'Ork-Kriegsherren – ihr Hackbeil kennt keine Gnade',
    'hint.champion.cave': 'Elite-Welle – der Kriegsherr der Tiefe fordert dich',
    'hint.hell.1': 'Feuerimps und Höllenritter – tritt ({@kick}) den Brennschild beiseite',
    'hint.hell.2': 'Flammenbeschwörer – ducke dich ({@down}) unter dem Feuerball',
    'hint.hell.3': 'Gehörnte Schlächter treten aus der Glut',
    'hint.horde': 'Die Hölle schickt ihre Champions',
    'lines.ruins': [
      'Die Nacht wird dunkler …',
      'Sie kommen in größerer Zahl',
      'Halte stand, Barbar',
      'Blut für den roten Mond',
      'Kein Rückzug. Keine Gnade.',
    ],
    'lines.forest': [
      'Äste greifen nach dir …',
      'Der Wald hat Augen',
      'Ein Heulen antwortet dem Mond',
      'Kein Pfad führt hinaus',
    ],
    'lines.swamp': [
      'Der Morast saugt an deinen Stiefeln',
      'Irrlichter locken ins Verderben',
      'Faulgas brennt in der Lunge',
      'Die Toten schwimmen nicht – sie warten',
    ],
    'lines.cave': [
      'Trommeln in der Tiefe',
      'Kein Mond dringt hier hinab',
      'Die Stollen stinken nach Ork',
      'Schwarze Klingen in schwarzer Nacht',
    ],
    'lines.hell': [
      'Die Hitze frisst an dir',
      'Kein Ende. Nur Feuer.',
      'Die Mauern schreien',
      'Zeig der Hölle, wer du bist',
      'Asche zu Asche',
    ],

    // Abschnitte
    'biome.ruins': 'DIE BLUTRUINEN',
    'biome.ruins.sub': 'Wo der rote Mond wacht',
    'biome.forest': 'DER FINSTERWALD',
    'biome.forest.sub': 'Zwischen den Stämmen lauert der Hunger',
    'biome.swamp': 'DAS TOTENMOOR',
    'biome.swamp.sub': 'Was hier versinkt, kehrt nie zurück',
    'biome.cave': 'DIE SCHWARZEN STOLLEN',
    'biome.cave.sub': 'Tief unten hausen Goblins und Orks',
    'biome.hell': 'DAS HÖLLENGEMÄUER',
    'biome.hell.sub': 'Alle Schrecken kehren zurück – stärker als je zuvor',

    // Gegner (derzeit nicht angezeigt / currently not displayed)
    'enemy.ghoul': 'Ghul',
    'enemy.cultist': 'Kultist',
    'enemy.archer': 'Skelettschütze',
    'enemy.brute': 'Brut',
    'enemy.werewolf': 'Werwolf',
    'enemy.huntsman': 'Geweihjäger',
    'enemy.spider': 'Riesenspinne',
    'enemy.treant': 'Moderhüne',
    'enemy.drowned': 'Moorleiche',
    'enemy.lizard': 'Echsenkrieger',
    'enemy.hag': 'Sumpfhexe',
    'enemy.troll': 'Moortroll',
    'enemy.goblin': 'Schwarzgoblin',
    'enemy.orcguard': 'Ork-Schildwache',
    'enemy.thrower': 'Goblin-Speerwerfer',
    'enemy.warlord': 'Ork-Kriegsherr',
    'enemy.imp': 'Feuerimp',
    'enemy.hellknight': 'Höllenritter',
    'enemy.pyromancer': 'Flammenbeschwörer',
    'enemy.demon': 'Gehörnter Schlächter',

    // Kampf-Texte
    'fx.noEnergy': 'Energie fehlt',
    'fx.whirlReady': 'WIRBEL BEREIT!',
    'fx.multiKill': 'MEHRFACH-KILL +200',
    'fx.blockedKick': 'GEBLOCKT – TRITT ({@kick})!',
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
    'hud.whirl': '{@special} – SCHWERTWIRBEL!',
    'hud.combo': 'COMBO ×{m}',
    'hud.hits': '{n} Treffer in Folge',
    'hud.record': 'REKORD {score}',
    'hud.left': '{n} Gegner verbleibend',
    'hud.waveDone': 'Welle geschafft',
    'hud.champion': 'CHAMPION',
    'hud.practice': 'TESTLAUF – zählt nicht für Rekorde',

    // Tasten & Steuerung
    'key.space': 'Leertaste',
    'key.shift': 'Umschalt',
    'key.ctrl': 'Strg',
    'key.alt': 'Alt',
    'key.tab': 'Tab',
    'key.caps': 'Feststell',
    'key.backspace': 'Rück',
    'key.delete': 'Entf',
    'key.esc': 'Esc',
    'key.enter': 'Enter',
    'key.mouse0': 'LMT',
    'key.mouse1': 'MMT',
    'key.mouse2': 'RMT',
    'key.mouse3': 'M4',
    'key.mouse4': 'M5',
    'key.wheelUp': 'Rad ↑',
    'key.wheelDown': 'Rad ↓',
    'key.none': '—',
    // Tastenspalte: Aktions-IDs (aktuelle Belegung) bzw. feste Tasten aus KEYS (pause, help)
    'strip': [
      [['left', 'right'], 'Laufen'], [['up'], 'Springen'], [['down'], 'Ducken'],
      [['slash'], 'Hieb'], [['kick'], 'Tritt'], [['block'], 'Block'], [['dodge'], 'Rolle'],
      [['special'], 'Wirbel'],
      [['pause'], 'Pause'], [['help'], 'Hilfe'],
    ],
    'controls.rows': [
      [['left', 'right'], 'Laufen', ''],
      [['up'], 'Springen', ''],
      [['down'], 'Ducken', 'Geschosse fliegen über dich hinweg'],
      [['slash'], 'Schwerthieb', 'hoher Schaden, etwas langsam'],
      [['kick'], 'Tritt', 'schnell, stößt weit zurück, bricht Schilde'],
      [['block'], 'Blocken (halten)', 'Treffer kosten Ausdauer · knapp: PERFEKT'],
      [['dodge'], 'Ausweichrolle', 'kurz unverwundbar, kostet Ausdauer'],
      [['special'], 'Schwertwirbel', 'bei voller Energie – trifft alle'],
      [['pause'], 'Pause', 'M: Ton · H: Tastenleiste · T: Sprache · C: Röhre'],
    ],
    'controls.title': 'STEUERUNG',
    'controls.survival': 'ÜBERLEBEN',
    'controls.tips': [
      'Weißes „!“ über einem Gegner: Angriff kommt – blocken oder wegrollen. Beides kostet Ausdauer.',
      'Rotes „!!“: unblockbar – roll dich hindurch ({@dodge}) oder geh auf Abstand.',
      'Treffer, Kills und perfekte Blocks laden die Energie.',
      'Triff, ohne getroffen zu werden: Combo bis ×4 Punkte.',
      'Jede überstandene Welle heilt 15 % Leben.',
    ],
    'controls.start': 'ENTER – In den Kampf',

    // Steuerungsmodi & Tastenbelegung
    'mode.keyboard': 'Nur Tastatur',
    'mode.mouse': 'Tastatur + Maus',
    'bind.title': 'TASTENBELEGUNG',
    'bind.mode': 'Modus',
    'bind.col.action': 'AKTION',
    'bind.col.key1': 'TASTE 1',
    'bind.col.key2': 'TASTE 2',
    'bind.action.left': 'Nach links',
    'bind.action.right': 'Nach rechts',
    'bind.action.up': 'Springen',
    'bind.action.down': 'Ducken',
    'bind.action.slash': 'Schwerthieb',
    'bind.action.kick': 'Tritt',
    'bind.action.block': 'Blocken',
    'bind.action.dodge': 'Ausweichrolle',
    'bind.action.special': 'Schwertwirbel',
    'bind.waiting': 'Drücke die neue Taste …  (ESC bricht ab)',
    'bind.waitingMouse': 'Drücke Taste oder Maustaste …  (ESC bricht ab)',
    'bind.help': '↑↓ wählen  ·  ←→ Spalte / Modus  ·  ENTER belegen  ·  ENTF leeren  ·  R Standard',
    'bind.back': 'ESC – Zurück zum Titel',
    'bind.backPause': 'ESC – Zurück zur Pause',

    // Pause & Game Over
    'pause.title': 'PAUSE',
    'pause.resume': 'P / ESC / ENTER – weiter',
    'pause.bindings': 'B – Tastenbelegung',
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
    'title.bindings': 'B – Key bindings',
    'title.mode': 'Controls: {mode}',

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
    'toast.mode': 'Controls: {mode}',
    'toast.bindReset': 'Default bindings restored ({mode})',
    'toast.bindReserved': 'That key belongs to the menus',
    'toast.bindNoMouse': 'Mouse buttons only in Keyboard + Mouse mode',
    'toast.bindWheelHold': 'The wheel cannot be held – choose a key',

    'wave.title': 'WAVE {n}',
    'wave.cleared': 'WAVE {n} SURVIVED',
    'wave.flawless': 'Flawless!  +500 points',
    'wave.rest': 'A moment’s rest – your wounds close',
    'wave.heal': '+{n} health',
    'hint.1': 'Ghouls smell blood – {@slash}: Slash · {@kick}: Kick · {@block}: Block',
    'hint.2': 'Shield cultists – a kick ({@kick}) breaks their guard',
    'hint.3': 'Skeleton archers – duck ({@down}) or block ({@block})',
    'hint.4': 'The Brood awakens – block its heavy blow',
    'hint.9': 'Red-glowing blows are unblockable – dodge!',
    'hint.champion.ruins': 'Elite wave – a champion of the Brood appears',
    'hint.forest.1': 'Werewolves and antlered hunters – a kick ({@kick}) splits the bark shield',
    'hint.forest.2': 'Giant spiders spit venom – duck ({@down})',
    'hint.forest.3': 'The mouldering giants awaken – their club grinds bone',
    'hint.champion.forest': 'Elite wave – an ancient mouldering giant rises',
    'hint.swamp.1': 'Bog corpses and lizard warriors – kick ({@kick}) the shell shield',
    'hint.swamp.2': 'Swamp hags hurl poison orbs – duck ({@down})',
    'hint.swamp.3': 'Bog trolls crawl out of the mud',
    'hint.champion.swamp': 'Elite wave – the lord of the mire draws near',
    'hint.cave.1': 'Black goblins and orc shieldguards – kick ({@kick}) through their guard',
    'hint.cave.2': 'Goblin spear-throwers – duck ({@down}) or block ({@block})',
    'hint.cave.3': 'Orc warlords – their cleaver knows no mercy',
    'hint.champion.cave': 'Elite wave – the warlord of the deep calls you out',
    'hint.hell.1': 'Fire imps and hell knights – kick ({@kick}) the burning shield aside',
    'hint.hell.2': 'Flame conjurers – duck ({@down}) beneath the fireball',
    'hint.hell.3': 'Horned butchers stride out of the embers',
    'hint.horde': 'Hell sends forth its champions',
    'lines.ruins': [
      'The night grows darker …',
      'They come in greater numbers',
      'Hold the line, barbarian',
      'Blood for the red moon',
      'No retreat. No mercy.',
    ],
    'lines.forest': [
      'Branches reach for you …',
      'The forest has eyes',
      'A howl answers the moon',
      'No path leads out',
    ],
    'lines.swamp': [
      'The mire drags at your boots',
      'Will-o’-wisps lure you to ruin',
      'Marsh gas burns in your lungs',
      'The dead do not swim – they wait',
    ],
    'lines.cave': [
      'Drums in the deep',
      'No moonlight reaches down here',
      'The tunnels reek of orc',
      'Black blades in a black night',
    ],
    'lines.hell': [
      'The heat gnaws at you',
      'No end. Only fire.',
      'The walls are screaming',
      'Show hell who you are',
      'Ashes to ashes',
    ],

    'biome.ruins': 'THE BLOOD RUINS',
    'biome.ruins.sub': 'Where the red moon keeps watch',
    'biome.forest': 'THE BLACKWOOD',
    'biome.forest.sub': 'Hunger lurks between the trunks',
    'biome.swamp': 'THE DEADMIRE',
    'biome.swamp.sub': 'What sinks here never returns',
    'biome.cave': 'THE BLACK DEEPS',
    'biome.cave.sub': 'Goblins and orcs dwell far below',
    'biome.hell': 'THE INFERNAL KEEP',
    'biome.hell.sub': 'Every horror returns – stronger than ever',

    'enemy.ghoul': 'Ghoul',
    'enemy.cultist': 'Cultist',
    'enemy.archer': 'Skeleton Archer',
    'enemy.brute': 'Brood',
    'enemy.werewolf': 'Werewolf',
    'enemy.huntsman': 'Antlered Hunter',
    'enemy.spider': 'Giant Spider',
    'enemy.treant': 'Mouldering Giant',
    'enemy.drowned': 'Bog Corpse',
    'enemy.lizard': 'Lizard Warrior',
    'enemy.hag': 'Swamp Hag',
    'enemy.troll': 'Bog Troll',
    'enemy.goblin': 'Black Goblin',
    'enemy.orcguard': 'Orc Shieldguard',
    'enemy.thrower': 'Goblin Spear-Thrower',
    'enemy.warlord': 'Orc Warlord',
    'enemy.imp': 'Fire Imp',
    'enemy.hellknight': 'Hell Knight',
    'enemy.pyromancer': 'Flame Conjurer',
    'enemy.demon': 'Horned Butcher',

    'fx.noEnergy': 'Not enough energy',
    'fx.whirlReady': 'WHIRL READY!',
    'fx.multiKill': 'MULTI-KILL +200',
    'fx.blockedKick': 'BLOCKED – KICK ({@kick})!',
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
    'hud.whirl': '{@special} – SWORD WHIRL!',
    'hud.combo': 'COMBO ×{m}',
    'hud.hits': '{n} hits in a row',
    'hud.record': 'HIGH SCORE {score}',
    'hud.left': '{n} enemies left',
    'hud.waveDone': 'Wave cleared',
    'hud.champion': 'CHAMPION',
    'hud.practice': 'PRACTICE RUN – not ranked',

    'key.space': 'Space',
    'key.shift': 'Shift',
    'key.ctrl': 'Ctrl',
    'key.alt': 'Alt',
    'key.tab': 'Tab',
    'key.caps': 'Caps',
    'key.backspace': 'Bksp',
    'key.delete': 'Del',
    'key.esc': 'Esc',
    'key.enter': 'Enter',
    'key.mouse0': 'LMB',
    'key.mouse1': 'MMB',
    'key.mouse2': 'RMB',
    'key.mouse3': 'M4',
    'key.mouse4': 'M5',
    'key.wheelUp': 'Wheel ↑',
    'key.wheelDown': 'Wheel ↓',
    'key.none': '—',
    'strip': [
      [['left', 'right'], 'Move'], [['up'], 'Jump'], [['down'], 'Duck'],
      [['slash'], 'Slash'], [['kick'], 'Kick'], [['block'], 'Block'], [['dodge'], 'Roll'],
      [['special'], 'Whirl'],
      [['pause'], 'Pause'], [['help'], 'Help'],
    ],
    'controls.rows': [
      [['left', 'right'], 'Move', ''],
      [['up'], 'Jump', ''],
      [['down'], 'Duck', 'missiles fly over you'],
      [['slash'], 'Sword slash', 'high damage, a bit slow'],
      [['kick'], 'Kick', 'fast, knocks far back, breaks shields'],
      [['block'], 'Block (hold)', 'each hit costs stamina · just in time: PERFECT'],
      [['dodge'], 'Dodge roll', 'brief invulnerability, costs stamina'],
      [['special'], 'Sword whirl', 'at full energy – hits everyone'],
      [['pause'], 'Pause', 'M: Sound · H: Key bar · T: Language · C: CRT'],
    ],
    'controls.title': 'CONTROLS',
    'controls.survival': 'SURVIVAL',
    'controls.tips': [
      'White “!” above an enemy: an attack is coming – block or roll away. Both cost stamina.',
      'Red “!!”: unblockable – roll through it ({@dodge}) or back off.',
      'Hits, kills and perfect blocks charge your energy.',
      'Strike without getting hit: combo up to ×4 points.',
      'Every wave you survive heals 15% of your health.',
    ],
    'controls.start': 'ENTER – Into battle',

    'mode.keyboard': 'Keyboard only',
    'mode.mouse': 'Keyboard + Mouse',
    'bind.title': 'KEY BINDINGS',
    'bind.mode': 'Mode',
    'bind.col.action': 'ACTION',
    'bind.col.key1': 'KEY 1',
    'bind.col.key2': 'KEY 2',
    'bind.action.left': 'Move left',
    'bind.action.right': 'Move right',
    'bind.action.up': 'Jump',
    'bind.action.down': 'Duck',
    'bind.action.slash': 'Sword slash',
    'bind.action.kick': 'Kick',
    'bind.action.block': 'Block',
    'bind.action.dodge': 'Dodge roll',
    'bind.action.special': 'Sword whirl',
    'bind.waiting': 'Press the new key …  (ESC cancels)',
    'bind.waitingMouse': 'Press a key or mouse button …  (ESC cancels)',
    'bind.help': '↑↓ select  ·  ←→ column / mode  ·  ENTER bind  ·  DEL clear  ·  R defaults',
    'bind.back': 'ESC – Back to the title',
    'bind.backPause': 'ESC – Back to the pause',

    'pause.title': 'PAUSE',
    'pause.resume': 'P / ESC / ENTER – resume',
    'pause.bindings': 'B – Key bindings',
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
  // {@aktion} → aktuell belegte Taste (z. B. {@kick} → K bzw. M4)
  const keys = (s) => (typeof s === 'string' && typeof Controls !== 'undefined'
    ? s.replace(/\{@(\w+)\}/g, (m, a) => (ACTIONS.includes(a) ? Controls.actionLabel(a) : m))
    : s);
  return Array.isArray(v) ? v.map(keys) : keys(v);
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
