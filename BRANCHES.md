# Branches – Übersicht

Kurzer Überblick, was in welchem Branch eingebaut oder geändert wird und was beim Mergen nach `main` hinzukommt. Neue Branches oben ergänzen; nach dem Merge den Status nachziehen.

---

## `ladebildschirm`

**Status:** gemergt am 30.12.2026 (v0.10.4)
**Spielversion:** v0.10.4

**Neu**
- Ladebildschirm (`js/loader.js`): Klinge in der Esse als Ladebalken, Runen, Baals Augen, Statuszeile und Ratschlag; am Ende Aufflammen und Übergang ins Studio-Intro (Nachtrag direkt auf `main`: wartet auf Taste oder Klick, echte Runeninschrift „Baals bani“)
- Alles wird vorab geladen und gebacken: Skripte, Sprite-Bögen, Titelbild, Kulissen aller Reiche, Lichtscheine, Shader (`Render.warmSteps`, `Gl.warm`)
- Fehlermeldung mit neuem Versuch, wenn ein Skript nicht lädt

**Geändert**
- `index.html`: Spielskripte als `<script type="text/x-game">`, der Lader hängt sie ein; `pixelfont` und `i18n` stehen gleich hinter `config`
- `js/game.js`: Start in `bootGame()`, den der Lader ruft; Skalierung als `fitScreen` in `js/config.js`
- `js/gl.js`: Shader werden erst alle angestoßen, dann abgeholt
- Der Drachenschädel im Hort entsteht beim Laden statt per Timer nebenher

**Zu wissen**
- Neue Skripte in `index.html` ebenfalls mit `type="text/x-game"` und `src` eintragen, sonst laufen sie vor dem Lader bzw. der Updater findet sie nicht
- Mindestens rund zwei Sekunden Ladebild, auch wenn alles im Cache liegt (`CFG.minFill`)

---

## `versions-hinweis`

**Status:** gemergt am 24.12.2026 (v0.10.2)
**Spielversion:** v0.10.2

**Neu**
- Hinweis auf eine neuere Spielversion (`Updater` in `js/update.js`): liest `GAME_VERSION` aus der `js/config.js` auf dem Server, beim Start und höchstens alle 10 Minuten, nur im Titel und in der Pause
- Banner im Titel (`drawUpdateNotice` in `js/render.js`): Klick, U oder Controller X frischt Skripte und Sprite-Bögen im Cache auf und lädt neu
- Pausemenü: Zeile neben der Versionsnummer, ohne Neuladen

**Geändert**
- `hint()` in `js/i18n.js` nimmt Platzhalter an wie `tr()`
- Neue feste Taste `KEYS.update`

**Zu wissen**
- Pushes ohne Versionssprung (Bugfixes) lösen keinen Hinweis aus
- Offene Tabs mit v0.10.1 oder älter bekommen keinen Hinweis, dort fehlt die Prüfung

---

## `klare-werte`

**Status:** gemergt am 23.12.2026 (v0.10.1)
**Spielversion:** v0.10.1

**Neu**
- Wertvorschau im Laden (unter der Beschreibung) und in der Segenswahl (unter den Karten, für die gewählte): `previewStats` in `js/status.js` rechnet an einer Kopie des Barbaren mit den Formeln des Status-Bildschirms, `drawPreview` in `js/render.js` zeichnet. Golden = besser, rot = schlechter, höchstens vier Werte; verdorbene Karten mit zwei Stufen und Fluch
- Zusätze nach Lage (`note` in `BOONS` / `SHOP_ITEMS`): Abzug der Stufe bei Heilung je Tötung, „Blutung und Glut bleiben unverändert“ bei Schadensboni

**Geändert**
- Alle Wirkungstexte von Waren, Blutsegen, Flüchen, Heimsuchungen und Baals Wette in DE und EN neu: knapp und sachlich, am Code abgeglichen, mit Obergrenzen und Boss-Ausnahmen
- „Energie“ statt „Wut“, „Tötung“ statt „Kill“ in allen Texten (Eigennamen und alte Chronik-Einträge bleiben)
- Zahlen in `desc()` und `apply()` teilen sich die Konstanten (`WARE`, `REVIVE`, `COMBO`, `GIFT.quake`, `WAGER_STAKE`); Beschreibungen laufen über `Boons.desc`, `Shop.desc`, `hauntDesc`
- Lebensbonus von Eisenhaut und Ewigem Blut als Feld `hp`, angewendet in `Boons.apply`
- Status-Bildschirm rechnet Stufe, Blutzoll, Blutdürre, Brüchigen Stahl, Eiserne Ration und Wutelixier ein
- Keine Änderung an der Balance

---

## `tiefe-bewegung`

**Status:** in `tiefe` gemergt am 23.12.2026 (v0.9.7), mit `tiefe` in `main` seit 23.12.2026 (v0.10.0)
**Spielversion:** v0.9.7 (kein Versionssprung, steigt erst beim Abschluss von `tiefe`)

**Neu – Paket (d) Bewegung in der Tiefe**
- Auftritt aus der Tiefe: Gegner wachsen im Portal in fünf Größenstufen heran (`enemyPortal` in `js/entities.js`, `DEPTH` in `js/render.js`). Wer aus Asche, Grab, Ei oder Glocke kommt, erscheint wie bisher
- Vharog, Azhul, Rattenkönig, Draugmar und Hrimgar kommen aus der Kulisse nach vorn, hinter Fackeln und Objekten vorbei (`fromDepth`, `approach` in `js/bosses.js`). Der Auftritt dauert weiter 2,8 s, danach stehen sie am selben Platz wie vorher
- Portale und Tore haben eine hintere und eine vordere Ringhälfte; der Barbar geht durch das Tor hindurch und verschwindet im Licht
- Trümmer zur Kamera (`addDebris`) bei Bossstampfern, stürzender Säule und Pulverfass, höchstens 8. Nie über dem Barbaren oder einer Ankündigung, keine bei Nebel, Sturm, Blendung und Albdruck
- Druckwelle (`addShock`, `SHOCKS` in `js/gl.js`) bei Erdspalter, Bossstampfern und Explosionen: 0,25 s, höchstens 3 Weltpixel, höchstens 2 zugleich, nur auf der Kulisse und nur in der Stufe Voll
- Alle Bossstampfer laufen über `bossStomp` (Risse, Druckwelle, Trümmer)

**Geprüft**
- Klassisch nach dem Auftritt pixelgleich mit `tiefe` (13 Reiche mit zwei Gegnern, 13 Bosse; bei Hrimgar steht nur das Gehbild in einem anderen Schritt)
- 13 Bosskämpfe in allen drei Stufen ohne Fehler, Druckwelle in 13 Reichen nur in Voll sichtbar
- `file://` in Chrome und Edge sowie in Firefox (Voll), Verlust und Rückkehr des Grafikkontexts
- Aschenacht, Baals Traum und Aschentraum in 13 Reichen; Auftritt der fünf Herren in allen Stufen des Spiels
- Nebel, Stürme, Blendung und Albdruck: Gegner aus der Tiefe sind nicht besser zu sehen als vorher, Trümmer fallen aus
- Champions mit allen 12 Affixen, Verborgene bleiben verborgen, vier Schattenbarbaren, vier Barbaren in fünf Paletten
- Offen: schwacher Rechner (Laptop mit integrierter Grafik), Safari

---

## `tiefe-boden-und-luft`

**Status:** in `tiefe` gemergt am 23.12.2026 (v0.9.7), mit `tiefe` in `main` seit 23.12.2026 (v0.10.0)
**Spielversion:** v0.9.7 (kein Versionssprung, steigt erst beim Abschluss von `tiefe`)

**Neu – Paket (c) Boden und Luft**
- Bodenspuren (Canvas 2D, in jeder Stufe): Blut nach Kills, Brandflecken nach Explosion, Feuersäule, Feuerband und Blitz, Risse nach Erdspalter und Bossstampfern. `addMark` in `js/entities.js`, höchstens 40, 20 s; laufen mit dem Fluchtboden (`drawMarks`)
- Hoher Vordergrund (`frontDense` in `js/backdrops.js`) in Ruinen, Finsterwald, Stollen, Wrackküste und Höllengemäuer, nur mit WebGL. Er öffnet sich um Barbar, Boss und Gefahrenzonen, Figuren scheinen überall durch
- Der Vordergrund liegt mit WebGL unter Wetter und Ankündigungen statt darüber
- Spiegelungen: Lachen im Totenmoor (`groundWet`, `wet` in `js/biomes.js`), Gezeitentümpel und Eisfläche (`PROP_WET`)
- Ziehender Nebel in der Nebelfarbe des Reichs, von Fackeln gefärbt (`MIST`); die gemalten Schwaden sind dafür ein Drittel schwächer. Das Ereignis Nebel ist unverändert
- Hitzeflimmern in Höllengemäuer, Drachenhort und Knochenwüste (`heat`), höchstens 2 Weltpixel, nur auf der Kulisse
- Spiegelungen, Nebel und Flimmern gibt es nur in der Stufe Voll
- `Gl.debug` kennt jetzt auch `mist` und `wet`

**Geprüft**
- Klassisch ohne Bodenspuren pixelgleich mit `tiefe` (13 Reiche)
- `file://` in Chrome und Firefox, Verlust und Rückkehr des Grafikkontexts, Bildgrößen 960×540 bis 1920×1080
- Offen: schwacher Rechner (Laptop mit integrierter Grafik), Safari

---

## `tiefe-licht`

**Status:** in `tiefe` gemergt am 23.12.2026 (v0.9.7), mit `tiefe` in `main` seit 23.12.2026 (v0.10.0)
**Spielversion:** v0.9.7 (kein Versionssprung, steigt erst beim Abschluss von `tiefe`)

**Neu – Paket (b) Licht** (WebGL-Schicht `js/gl.js`)
- Echtes Licht (`Lights`): Fackeln, Feuer, Lava, Brandgeschosse, Explosionen, Blitze, Händlerlaterne, Bosskern. Höchstens 16 je Bild, die drei stärksten werfen Schlagschatten und blenden weich um
- Schatten von Figuren und hohen Arena-Objekten (neue Objektebene `P` für Säule, Glocke, Spiegel, Katapult, Scheiterhaufen)
- Randlicht an den Figuren, Lichtfahnen vom Mond (`shaft` je Reich in `js/biomes.js`, beim Blutmond rot), Glühen heller Stellen
- Regler: `LIGHT` in `js/render.js`, je Reich `lightK` (Fackelstärke) und `rimUp` (Licht von unten: Drachenhort, Hölle), je Stufe `amb` in `TIER_FX`
- Option **Grafikeffekte** (Voll, Sparsam, Klassisch), gespeichert unter `baalbarian.gfx`; heißt nicht „Effekte“, weil so schon der Lautstärkeregler heißt
- Selbsttätiges Herunterschalten (`Gfx.watch`): drei Sekunden unter 50 Bildern/s im Kampf, nur für die Sitzung, nie nach eigener Wahl oder mit `?gfx=`
- `Gl.debug` kennt jetzt auch `props`, `light`, `rim`, `shafts`, `glow`

**Geprüft**
- Klassisch pixelgleich mit `tiefe` (13 Reiche, je eine Szene mit Säule und Glocke)
- `file://` in Chrome und Firefox, Verlust und Rückkehr des Grafikkontexts
- Offen: schwacher Rechner (Laptop mit integrierter Grafik), Safari

---

## `tiefe-raum-und-luft`

**Status:** in `tiefe` gemergt am 23.12.2026 (v0.9.7), mit `tiefe` in `main` seit 23.12.2026 (v0.10.0)
**Spielversion:** v0.9.7 (kein Versionssprung, steigt erst beim Abschluss von `tiefe`)

**Neu – Paket (a) Raum und Luft** (alles Canvas 2D, auch mit `?gfx=classic` und ohne WebGL)
- Fluchtboden: Jede Bodenzeile ist um die Arenamitte gestreckt und läuft entsprechend schneller, unten 1,35-fach (`FLOOR_K` in `js/render.js`). Die Fußlinie läuft genau mit der Spielebene, Füße rutschen nicht. Gilt auch für Lavarisse und Storybilder
- Wackeln nach Tiefe (`SHAKE`): Himmel steht, fern 0,15, Mitte 0,45, Boden 1 bis 1,25, Vordergrund 1,4 (nur waagerecht)
- Luftperspektive: Dunst in der Nebelfarbe über ferner (35 %) und mittlerer Ebene (15 %), einmal beim Backen (`HAZE`). `haze` je Reich regelt nach: Sternenturm und Hölle 0,5, Ruinen 0,7, Küste 0,75, Friedhof und Seuchendorf 0,8
- Partikel in drei Tiefen (`MOTE_Z` in `js/biomes.js`, Feld `z` am Emitter, auch als Liste, die reihum gilt). Vorn höchstens 12, nie nah am Barbaren oder über dem HUD, keine bei Nebel, Sturm, Blendung und Albdruck
- Titelbild folgt der Maus (`TILT`), vorn höchstens 8 Weltpixel; ohne Maus pendelt es in 14 s

---

## `tiefe`

**Status:** gemergt am 23.12.2026 (v0.10.0), Sammel-Branch für das Tiefe-Update
**Spielversion:** v0.10.0 – „FIRE & SHADOW UPDATE“

**Enthält:** Paket (0) Fundament, Paket (a) Raum und Luft (Abschnitt `tiefe-raum-und-luft`), Paket (b) Licht (Abschnitt `tiefe-licht`), Paket (c) Boden und Luft (Abschnitt `tiefe-boden-und-luft`) und Paket (d) Bewegung in der Tiefe (Abschnitt `tiefe-bewegung`)

**Neu – Abschluss (v0.10.0)**
- `GAME_VERSION` 0.10.0, Update-Name „FIRE & SHADOW UPDATE“ (`title.update`), neue Gruppe in der Chronik, Versionsverlauf in beiden Teilen der README
- Beim Merge noch offen: Probespiel von Hand, schwacher Rechner (Laptop mit integrierter Grafik), Safari

**Neu – Paket (0) Fundament**
- `js/gl.js`: WebGL-2-Schicht zwischen Welt und Bildschirm; der Shader reicht das Bild noch unverändert durch
- Figurenebene `F` (`figs`, `toFigs` in `js/render.js`): Gegner, Bosse, Barbar und Händler. Nicht darin: verborgene Champions (`veilAlpha` unter 0,5), Abgetauchte, Nachbilder, Malakars Trugbilder, Ulgroth am Horizont
- Deckebene `O`: Wetter, Ankündigungen, Geschosse, Vordergrund, Stimmung, Vignette; liegt als 2D-Canvas über dem WebGL-Bild
- Farbschleier (Blutmond, Hart, Albtraum) liegen als `multiply` auf dem fertigen Bild statt im Shader (`tint`, `composeGl`); was darüber gehört, kommt auf `O2`
- Sprite-Pakete `assets/sprites/data/<typ>.js` für `file://`, erzeugt mit `node tools/sprite-pack.js`; im Dev-Modus über `http` meldet die Konsole veraltete
- Rückfall auf das bisherige Bild ohne WebGL 2, bei Software-Rendering, gesperrter Textur, Shader-Fehler und verlorenem Grafikkontext; Grund in der Konsole (`[gl]`)
- `?gfx=full|light|classic` (seit `tiefe-licht` das Objekt `Gfx` samt Option im Menü). `Gl.debug = 'figs'` in der Konsole zeigt die Figurenebene

**Bildvergleich mit v0.9.7**
- Klassisch: pixelgleich (13 Reiche in drei Stufen, Wetter, Mosaik, 13 Bosse)
- WebGL: höchstens 3 von 255 Farbstufen Abweichung, mit zwei Ausnahmen: Ankündigungen werden doppelt gezeichnet, Warnkreise wirken etwas kräftiger und liegen über den Füßen; der Schein des Zeitrisses ist vor hellem Himmel etwas schwächer

---

## `github-pages`

**Status:** gemergt am 10.12.2026 (v0.9.7)
**Spielversion:** v0.9.7 (kein Versionssprung)

**Geändert – Hosting**
- Spiel zieht von Netlify zu GitHub Pages: https://kluceka1982.github.io/Baalbarian/ (Quelle: `main`, Wurzelordner); dafür wird das Repo öffentlich, Pages geht im kostenlosen Plan nur bei öffentlichen Repos
- `.nojekyll`: Pages liefert die Dateien unverändert aus, ohne Jekyll-Lauf
- Neue Adresse in `README.md` (Kopf) und `LICENSE` (beide Teile)
- Spielstände liegen im `localStorage` je Adresse: Was Spieler auf netlify.app gespeichert haben, erscheint auf github.io nicht; Bestenlisten lassen sich per Export/Import mitnehmen

---

## `lizenz`

**Status:** gemergt am 10.12.2026 (v0.9.7)
**Spielversion:** v0.9.7 (kein Versionssprung)

**Neu – Lizenz**
- `LICENSE` (Englisch und Deutsch): Copyright 2026 Philipp Kluck, alle Rechte vorbehalten; Spielen und Ansehen des Quellcodes erlaubt, Kopieren, Ändern, Weitergeben und Weiterverwenden nur mit schriftlicher Erlaubnis
- lamejs in `tools/vendor/` behält seine LGPL-3.0
- README beide Teile: neuer Abschnitt „Lizenz“ / „License“ vor dem Versionsverlauf

---

## `bluteid-seltener`

**Status:** gemergt am 10.12.2026 (v0.9.7)
**Spielversion:** v0.9.7 (Feinschliff am Bluteid, kein Versionssprung)

**Geändert – Bluteid**
- Tafel nur noch selten: höchstens eine je Reich (`g.vowRealm`), Chance 0,37 je freier Welle (`vowDue`, `VOW_CFG.chance`), im Schnitt etwa 3 je Durchgang; sonst folgt ohne Tafel und Vorzeichen gleich die nächste Welle (`afterFreeWave`)
- Keine Frist mehr, die Tafel wartet auf die Wahl
- Eide härter und besser bezahlt (`VOWS`): Klingen ×1,4, Horde ×1,5, Eisen ×1,5, Fürsten +2, Hast ×1,25; Gold +75 bis +100 %, 1.500–2.000 Punkte
- Durst sperrt jede Heilung in und nach der Welle außer dem Heiltrank (`vowDry`, `healPlayer` mit `drink`)
- Unter einem Eid kommt kein Duell, vor dem geplanten Tribunal (Hart) kein Eid
- Testparameter `?vow=1`; Chronik und README beide Teile angepasst

---

## `lebensleiste-feste-laenge`

**Status:** gemergt am 10.12.2026 (v0.9.7)
**Spielversion:** v0.9.7 (kleine HUD-Korrektur, kein Versionssprung)

**Geändert – Lebensleiste des Barbaren**
- Immer 200 px lang (bisher bis zu +60 px durch Lebens-Upgrades); Zahl und Blutschilde rücken nicht mehr Richtung Wellentitel
- Fünf Optik-Stufen nach Lebensmaximum (`HP_TIERS`, `hpTier` in `js/render.js`): Bronze, Kupfer ab 160, Silber ab 220, Gold mit Dornkappe ab 300, Gold mit Glutschimmer ab 400
- Segmente bleiben mindestens 10 px breit (`hpSeg`): je nach Maximum 10, 20, 50 … Leben je Segment
- Ändert sich das Lebensmaximum, blinkt auch der Rahmen golden

---

## `balancing-bluteid`

**Status:** gemergt am 09.12.2026 (v0.9.7)
**Spielversion:** v0.9.7 („BLOOD NOBILITY UPDATE“)

**Neu – Bluteid und seltenere Segenswahl**
- Gewöhnliche Segenswahl nur nach jeder zweiten Welle und vor dem Boss (`boonWave`, `BOON_RHYTHM` in `js/vows.js`); 15 statt 25 je Durchgang
- Bluteid-Tafel in den freien Wellen (neu `js/vows.js`, Zustand `VOW`, `drawVow` in `js/render.js`): Vorzeichen der nächsten Welle (Gegner, neue Typen, folgender Herr) und zwei von sechs Eiden (`VOWS`) oder Weiterziehen; Eid wirkt über `vowDiff` (g.diff), `buildWave` (Anzahl, Champions), `waveCleared` (Heilung) und `vowGold` in `dropGold`
- Kopfgeld und Wette zahlen einen Goldbeutel (`EVENT_PURSE`, `payPurse`) statt einer Segenswahl; Schatten und Tribunal bleiben

**Geändert – Balancing**
- Segen: Raserei 0,05, Erster Streich 0,3, Fallwucht 0,2, Goldgier 0,07, Blutrausch ×1,5 (`BOND.rush.heal`), Blutschild/Sturmflug `fixedMax`; Abgrundsegen 0,06 / 0,95 / 20 / 0,1
- Waren: Höllenstahl 0,12, Blutpakt 0,25, Krone 0,025, Bemalung ×1,15, Steinhaut ×0,85, Krähenmünze ×1,3, Geierkralle 0,1, Blutrausch 2, Schwur 900, Bärenherz NG+ 20 (`WARE`, `SHOP_BUFF`); Reliquie 1× je Besuch, 200 + 125; Verbotene 800 + 400
- Preise: `SHOP_PRICE` ×1,5 (Trank/Würfel ×1,25), Stufen-Feld `price` 1 / 1,2 / 1,4, im Abstieg +0,1 je Kreis
- Stufen: `gold` 1 / 1,25 / 1,5, neues `leech` 1 / 0,75 / 0,6 (Kill-Heilung); Abstieg: Gold +0,25 je Kreis (von Punkten entkoppelt), `leech` −0,05 je Kreis (min. 0,4)
- Obergrenzen wachsen nur je zwei Stufen/Kreise (`capGrow`, `CAP_GROW`, höchstens +3)
- Blutmaß: Deckel 2,0 / 1,45 / Boss 2,2, im Abstieg je Kreis höher (`endlessCap`), `gearW` für starke Waren, neue Schätz-Erwartung (Hart 48 + 2,1, Albtraum 105 + 2,3, Abstieg 48 + 57 + 2,2)
- Gesicherte Stände (NG+-Erbe, Runenstein) tragen `bal`; ältere rechnet `rebalanceKit` in `cleanKit` nach
- Version 0.9.7, Chronik, README beide Teile

---

## `steuerungs-tafel`

**Status:** gemergt am 08.12.2026 (v0.9.6)
**Spielversion:** v0.9.6 („BLOOD NOBILITY UPDATE“)

**Neu – Steuerungs-Tafel vor Welle 1**
- `drawControls` neu: drei Reiter „Dein Barbar“ · „Die Feinde“ · „Überleben“ (`g.controlsPage`, `controlsPageTo` in `js/menu.js`); blättern mit ←/→ bzw. Bewegungstasten, Mausrad, LB/RB, Klick auf Reiter (`ctrlTab`)
- Dein Barbar: 3 × 3 Move-Karten mit Standbild des gewählten Barbaren in seiner Palette, Tastenkappen und Unterzeile; neue Texte `hero.<id>.smashSub`
- Die Feinde: Ghul, Kultist, Skelettschütze, Brut als die vier Rollen mit Konter; Warnzeichen ! / !!; Champion (Kultist in Elite-Farben mit Siegel, Gabe und Leiste)
- Überleben: Ausdauer, Energie, Combo, Wellenheilung, Gold/Tränke mit HUD-Grafik; Pause & System mit Tastenkappen
- Kein 15-s-Autostart mehr: die Tafel wartet auf Enter, Wirbel oder Klick
- Neue Helfer `drawSpriteUI`, `placeSprite`, Umrisstabelle `CTRL_BOX` (am Sprite gemessen); `drawControlRows`, `controls.rows`, `controls.tips`, `controls.survival` entfallen
- Version 0.9.6, Chronik, README beide Teile

---

## `blutsaga`

**Status:** verworfen am 08.12.2026 (nie gemergt, Branch gelöscht)
**Spielversion:** – (Bastelstand auf v0.8.14, keine eigene Version)

**Verworfen – Blutsaga / Baalbarian 2.0**
- Das Konzept `docs/baalbarian-2.md` (Sidescroller-Modus) wird nicht weiterentwickelt
- M0 Sandkasten lag nur auf dem Branch (Kacheln, Testraum, senkrechte Kamera, Sprunggefühl, Aktion `jump`, Regressionslauf `?replay=`); er wurde ohne Merge gelöscht
- Auf `main` entfernt: versiegelte Hauptmenü-Kachel „Blutsaga“ (`tile.saga*`, Symbol `menuSaga`), README beide Teile; der Versionsverlauf v0.8.10 bleibt als Geschichte
- `Controls.load` gibt Belegungen, die der Branch umgezogen hatte (Wirbel auf O, Leertaste/A bei `jump`), ihren Standard zurück

---

## `barbaren-gestalt`

**Status:** gemergt am 06.12.2026 (v0.9.5)
**Spielversion:** v0.9.5 („BLOOD NOBILITY UPDATE“)

**Neu – Kampfweise und Gestalt aus der Barbarenwahl**
- Jede Karte hat unten zwei gerahmte Knöpfe „Kampfweise“ / „Gestalt“ mit Tastenkappe (`drawSelectCardButtons` statt `drawSelectInfoLink`, Trefferflächen `heroInfoCard` / `heroGuiseCard`); Werte-Balken 4 Einheiten höher
- Neuer State `GUISE` (`openGuise` / `updateGuise` in `js/game.js`, `drawGuise` in `js/render.js`): fünf Palettenplätze mit Vorschau und Herkunft, Beinamen-Raster (global, `Deeds.setTitle`), Porträt in der Farbe unter dem Zeiger
- Spoilerfrei: gesperrte Farben nur „???“ mit Schloss und Silhouette, gesperrte Beinamen nur als Anzahl; `palette.locked*` gelöscht, `pickPalette` nur noch mit Verweigerungston
- Barbarenwahl: Farbtupfer entfernt, ↑/↓ springt nur zwischen errungenen Farben (`nextOpenPalette`); Kampfweise-Fuß mit Link „G – Gestalt“
- Neue feste Taste `KEYS.heroGuise` (G, RB); neue Texte `guise.*`, `select.guise`, `heroInfo.guise` (de/en)
- README beide Teile (Version, Tastentabellen, Versionsverlauf), Chronik 0.9.5

---

## `blutadel-version`

**Status:** gemergt am 06.12.2026 (v0.9.4)
**Spielversion:** v0.9.4 („BLOOD NOBILITY UPDATE“, alle Blutadel-Pakete zusammen)

**Geändert – Blutadel als ein Versionssprung**
- Die Pakete 1–9 (lokal v0.9.4–v0.9.13, nicht gepusht) erscheinen zusammen als v0.9.4: `GAME_VERSION` 0.9.13 → 0.9.4
- Chronik (de/en): ein Eintrag „Blutadel“ / „Blood Nobility“ mit 8 Punkten statt zehn Einträgen (Ausnahme von der 3–5-Regel, im Kommentar vermerkt)
- README beide Teile: ein Versionsverlauf-Eintrag v0.9.4 mit den neun Paketen als Unterpunkten (Details unverändert, Zwischenstände „Jetzt N Taten“ entfernt); Umstellungs-Hinweis „viermal“
- CLAUDE.md: vierte Umstellung vermerkt; Code-Kommentare „seit v0.9.x“ → „seit v0.9.4“, `DEED_GOLD_OLD` „bis v0.9.3“
- Die Abschnitte der Blutadel-Branches unten behalten ihre Zwischennummern; Commits bleiben unverändert

---

## `blutadel-taten`

**Status:** gemergt am 06.12.2026 (v0.9.13)
**Spielversion:** v0.9.13 („BLOOD NOBILITY UPDATE“, Paket 9 des Blutadel-Konzepts)

**Neu – Abschluss der Ruhmestaten**
- `DEED_GOLD_PAL` 35 → 46 (die Hälfte von 93, abgerundet); `Deeds.goldOpen()` statt `count() >= DEED_GOLD_PAL` in `js/mastery.js` und `drawDeeds`
- Speicher `baalbarian.deeds` jetzt `v: 2` mit `gold`: Stände `v: 1` mit mindestens 35 Taten (`DEED_GOLD_OLD`) behalten Blutgold; gleich beim Laden gesichert, `merge` übernimmt den Vermerk aus Exportdateien
- Kopfkommentar (93 Taten) und `omenReader` waren schon nachgezogen; Retro-Vergabe der neuen Zähler-Taten läuft über `Deeds.init`
- README beide Teile: 93 Taten (15 / 47 / 31), 15 Beinamen, Blutgold 46; Version 0.9.13, Chronik

---

## `blutadel-siegel`

**Status:** gemergt am 06.12.2026 (v0.9.12)
**Spielversion:** v0.9.12 („BLOOD NOBILITY UPDATE“, Paket 8 des Blutadel-Konzepts)

**Neu – Siegesmal: Siegel je Stufe am Barbaren**
- `js/stats.js`: je Barbar `baal` [3] und `deep` (in `STATS_HERO`); gezählt in `cleared()`, `circleReached()` und `runEnded()`; `merge` nimmt beide mit
- Migration `sealMigrate` (Flag `seals`): Ruhmeshalle (`clears`, `ending`), Abgrund-Tafel (`circle`), Siege ohne Siegel → Normal; auch nach einem Import
- `js/render.js`: `drawSeal` / `drawHeroSeals` (Stufenfarben, „?“-Umriss bis `best.ng`, römische Ziffer für `deep`) auf der Barbarenkarte, im Statistik-Reiter Barbaren und in der Grad-Zeile des Status; `selectMasteryLine` nennt „Baal gestürzt: …“ (`select.seals`)
- Ruhmestaten `threeSeals` (Gold, Beiname, Symbol `dSeals`) und `nightmareBond` (Gold, veil 2) – jetzt 93 Taten (Gold-Palette bleibt bei 35, Anpassung in Paket 9)
- Version 0.9.12, Chronik, README beide Teile

---

## `blutadel-bosse`

**Status:** gemergt am 06.12.2026 (v0.9.11)
**Spielversion:** v0.9.11 („BLOOD NOBILITY UPDATE“, Paket 7 des Blutadel-Konzepts)

**Neu – zähere Herren (ab Hart, im Abstieg ab Kreis II)**
- Blutmaß am Boss: `startBoss` gibt `Might.measure('boss').f` an `new Boss(id, g, might)`; `N.hp` × `bossHp` (≤ 1,6), `N.dmg` × `dmg` (≤ 1,25); Phasenschutz bleibt, Gefolge ohne Blutmaß, Vorschaubilder ohne
- Grundleben `bossHp` Hart 1,8, Albtraum 2,6 (Abstieg ab Kreis IV weiter ×1,3 je Kreis); `bossDmg` unverändert
- Teilheilung: Stufenfeld `bossHeal` (1 / 0,6 / 0,4, `ENDLESS.bossHeal` 0,3 ab Kreis IV) = Anteil des fehlenden Lebens; Banner-Feld `note` zeigt die Regel (`boss.heal`)
- Ruhmestat `threadbare` (Herren, Silber, veil 1, unter 30 % Leben zu Kampfbeginn, `R.boss.startHp`) – jetzt 91 Taten (Gold-Palette bleibt bei 35, Anpassung in Paket 9)
- Dev-Menü: Herren mit Leben und Schaden
- Version 0.9.11, Chronik, README beide Teile

---

## `blutadel-blutmass`

**Status:** gemergt am 06.12.2026 (v0.9.10)
**Spielversion:** v0.9.10 („BLOOD NOBILITY UPDATE“, Paket 6 des Blutadel-Konzepts)

**Neu – Blutmaß wirkt, neue Grundzahlen (ab Hart, im Abstieg ab Kreis II)**
- `js/might.js`: P_ref aus dem Code geschätzt statt der Arbeitswerte: Hart 60 + 2,6 je Welle, Albtraum 130 + 2,8, Abstieg ab Kreis II 60 + 70 je Kreis + 2,7 je Welle
- `Might.wave` legt die Faktoren in `startWave` auf `g.diff` (Leben, Schaden, `D.might`); gewöhnliche Gegner und Gefahren voll
- `Might.cut` / `MIGHT.special` 0,5: Champions, Schwergewichte, Hauptleute und Schatten nur mit dem halben Überschuss (`Enemy`, `Shadow`)
- Bosse und Gefolge unberührt (`startBoss` ohne Blutmaß, Paket 7)
- Grundzahlen §5.1: Hart 1,75 / 1,45 und `tokensLate: 11` (`waveDifficulty`), Albtraum 2,6 / 1,85; `bossHp`/`bossDmg` unverändert
- Dev-Menü (Reiter Blutmaß): Zeile „Sondergegner“
- §6 (Abstieg) war bis auf die Blutmaß-Kurve schon mit den Paketen 2–5 da
- Version 0.9.10, Chronik, README beide Teile

---

## `blutadel-heimsuchungen`

**Status:** gemergt am 06.12.2026 (v0.9.9)
**Spielversion:** v0.9.9 („BLOOD NOBILITY UPDATE“, Paket 5 des Blutadel-Konzepts)

**Neu – Heimsuchungen je Reich (ab Hart, im Abstieg ab Kreis II)**
- Neue Datei `js/hauntings.js`: `HAUNT` (Zahlen), `HAUNTS` (12 Einträge mit `col`, `sig`, `danger`, `excl`, `diff`), `hauntIds` / `hauntOn` / `hauntDiff` / `hauntPay`, `rollGateHaunts`, Aschenregen (`hauntTick`, Hazard `ashfall`), Blutdurst (`hauntThirst`), Kriegszug (`warpathDue`), Zählung (`hauntCleared`)
- Stufenfelder `haunts` / `hauntRuins` in `NG_PLUS` (Hart 1/0, Albtraum 1/1), Abstieg ab Kreis IV 2/1, ab Kreis VIII `hauntDire`
- Tore: `g.offer.haunts` (Würfeln in `summonMerchant` / `rerollGates`, nachgewürfelt in `openGates`), Tor-Feld `haunt` (am Index, nicht am Ziel – stimmt am Trugportal); `passGate` setzt `g.haunt`; `validOffer` bereinigt sie im Runenstein
- Einhängepunkte: `Enemy` (Eisenhaut, Kolossnacht-Zorn), `leaveRemains`, Blitztakt und `affixAllowed` (Gewitterhimmel), `startWave` / `buildWave` (`hauntDiff`, Kolossnacht-Deckel, Kriegszug, Banner), `pickTheme` (Rudelzeit), `damagePlayer` (Blutdurst; Geschosse tragen jetzt `shooter`), `waveCleared` / `killEnemy` (Mondlose Nacht), `captainEntries` (Fürstenblut), `addScore` / `dropGold` / `wraithGold` (Lohn)
- Anzeige: Tor-Plakette (Siegel, Name, Schädel; am Tor Regel und Lohn), Banner, HUD-Siegel, Pausemenü, Status (Reiter Blutsegen), Plattenzeichen über Eisenhaut-Schildträgern, Wetterleuchten und Donner bei Gewitterhimmel
- Zähler `Stats.data.haunt`; Ruhmestaten `haunted` (Beiname) und `direHaunt` (Reiche & Arena, veil 1) – jetzt 90 Taten
- Testparameter `?haunt=<id>[,<id>]`, Dev-Menü (Zufall): Heimsuchung des laufenden Reichs an/aus
- Version 0.9.9, Chronik, README beide Teile

---

## `blutadel-tribunal`

**Status:** gemergt am 05.12.2026 (v0.9.8)
**Spielversion:** v0.9.8 („BLOOD NOBILITY UPDATE“, Paket 4b des Blutadel-Konzepts)

**Neu – Schattentribunal (ab Hart, im Abstieg ab Kreis II)**
- Ereignis `tribunal` (`ng: 1`, `own`: nie aus dem Beutel, `eventAllowed`), Stufenfeld `tribunal` in `NG_PLUS`
- `js/shadow.js`: `Shadow` mit `o.hero`, `o.ai`, `o.tribunal` (fremde Barbaren, gemeinsames Token); `tribunalPlan` / `tribunalDue` (Asche-Regel 30 % je Reich in Abschnittswelle 3/4, sonst Höllengemäuer; Traum-Regel statt eines Schattens), `tribunalEntries`, `tribunalTick` (höchstens zwei zugleich), `tribunalCleared`
- `SHADOW.tribunalHp` / `tribunalJoin` / `tribunalJoinT` / `tribunalGap`; Lohn 3.000 Punkte, Gold je Schatten, eine seltene Segenswahl („Schattengabe“)
- Hauptmann weicht dem Tribunal aus (`captainDue`); Runenstein sichert `tribunalDone`
- Zähler `tribunals` (gesamt und je Barbar, `STATS_HERO`); Ruhmestaten `tribunal`, `allMirrors` (Beiname), `tribunalUntouched` (Asche & Traum, veil 1, Symbol `dTribunal`) – jetzt 88 Taten
- Dev-Hitbox-Anzeige: Hieb, Tritt und Wirbel der Schatten; Testparameter `?tribunal=1`
- Behoben (aus Paket 4): Duell in Abschnittswelle 4 verdrängte den Hauptmann → `captainLast`, Duell zurück in den Beutel; Traum-Regel: nach Baals Wette wartet der Schatten im Höllengemäuer aufs Tribunal
- Schicksal-Seite der Statistik: Zeilenhöhe 17 (13 Ereignisse)
- Version 0.9.8, Chronik, README beide Teile

---

## `blutadel-hauptmann`

**Status:** gemergt am 05.12.2026 (v0.9.7)
**Spielversion:** v0.9.7 („BLOOD NOBILITY UPDATE“, Paket 4 des Blutadel-Konzepts)

**Neu – Champion-Hauptmann, Leibwache, Leibgarde (ab Hart)**
- Neue Datei `js/captains.js`: `CAPTAIN`, `captainDue` (einmal je Reich in Abschnittswelle 3/4, Ruinen nur 4, nie mit Schatten, Duell oder Leibgarde; Abstieg ab Kreis IV zwei je Reich), `captainQueue`, `captainSpawn`, `captainSlain`, `bodyguardThink`, `warbandTick`
- Stufenfelder `captains`, `captainHp` (4 / 5), `captainAffixes` (2 / 3, Abstieg bis 4); Schaden ×1,4; Maßstab 1,2 mit Banner-Overlay, Balken unten (`drawCaptainBar`), Name je Reich (13 Listen, de/en)
- Hitboxen: `Enemy.reach` (Hauptmann-Schwergewicht bis zur gemessenen Waffenspitze, `CAPTAIN_TIP`), `Enemy.attackBox` (Überkopfhieb × scale), feste Maße der Sonderangriffe × `e.scale`; Leibwache darf durch ihren Hauptmann hindurch (`separateEnemies`); Dev-Hitbox-Anzeige zeigt den Hieb der Gegner
- Leibwache: 2 Schildträger (Leben ×1,3), stellen sich vor ihn, fliehen nach seinem Tod (`rout`)
- Lohn: 2.500 Punkte × Stufe, Gold wie drei Champions, Heiltrank bzw. +25 % Leben
- Ereignis `warband` (Feld `ng: 1`, `eventAllowed`), Regeneration 2 %/s mit Wimpel, Omen-Paare mit Nebel und Blutmond, `SHADOW_NO_EVENT`
- Ruhmestaten `captainHunter`, `captainUntouched`, `noGuard` (Omen, veil 1, Zähler `captains`, Symbole `dCaptain`/`dBanner`) – jetzt 85 Taten; `omenReader` zählt nur Ereignisse ohne `ng`
- `Sfx.captainHorn`, Testparameter `?captain=1`
- Version 0.9.7, Chronik, README beide Teile

---

## `blutadel-schwergewichte`

**Status:** gemergt am 05.12.2026 (v0.9.6)
**Spielversion:** v0.9.6 („BLOOD NOBILITY UPDATE“, Paket 3 des Blutadel-Konzepts)

**Neu – Schwergewichte (ab Hart)**
- Neue Stufenfelder in `NG_PLUS`: `heavyHp` / `heavyDmg` (1 / 1 · 1,35 / 1,1 · 1,6 / 1,15, mal `champHp` / `champDmg`), `poise` { hits, armorT } (2 / 1,4 · 2 / 1,8 · 1 / 2,0), `wrath` (0 · 0,35 · 0,4), `stunCut` (1 · 0,75 · 0,6)
- Zorn (`heavyWrath`, `WRATH`): unter dem Lebensanteil roter Dampf, Brüllen, rötlicher Schein, Tempo ×1,2, Ausholen ×0,85; Hiebe lassen ihn nicht mehr taumeln, Tritt und Erdspalter schon (`Enemy.armored`)
- Erdspalter-Betäubung über `smashStunMul` (Champions × 0,6, Schwergewichte × `stunCut`)
- Abstieg ab Kreis IV: `heavyHp` 1,6 + 0,05 je Kreis
- Ruhmestat `wrathBreaker` (Kampfkunst, Bronze, veil 1, 50 Kills im Zorn, Zähler `wrathKills`, Symbol `dWrath`) – jetzt 82 Taten (Gold-Palette bleibt bei 35, Anpassung in Paket 9)
- Version 0.9.6, Chronik, README beide Teile

---

## `blutadel-mehr-champions`

**Status:** gemergt am 05.12.2026 (v0.9.5)
**Spielversion:** v0.9.5 („BLOOD NOBILITY UPDATE“, Paket 2 des Blutadel-Konzepts)

**Neu – mehr Champions, neue Affixe**
- Mindestzahl je Welle `waves.champMin` ab `waves.champFrom` (Normal 1 ab Welle 6 statt `marked`, Hart 2, Albtraum 3 ab Welle 3); Champion-Chance Hart 0,12
- Stärke je Stufe: `champHp` / `champDmg` (1,6 / 1,25 · 1,8 / 1,3 · 2,0 / 1,35), Affixe Hart 1 + 50 %, Albtraum 2 + 25 %, `affixCd` Albtraum 0,85
- Abstieg ab Kreis IV: champMin 3 + ⌊k/2⌋ (≤ 6), champHp +0,1 je Kreis (≤ 2,6), drei Affixe, affixCd × 0,95^k (≥ 0,6)
- Drei neue Affixe: Eisig (Kälte `p.chill`, Eisnova ohne Schaden), Sturmgeladen (Blitzruf, letzter Blitz beim Tod; nicht auf Stufen mit Blitzschlag), Seelenband (halber Schaden auf den nächsten gewöhnlichen Gegner, `soulShare` in `hitEnemy`)
- Gold: Champions ab Hart ×2,5 (`champGold`), Kopfgeld und Schatten bleiben ×4
- Version 0.9.5, Chronik, README beide Teile

---

## `blutadel-champions`

**Status:** gemergt am 05.12.2026 (v0.9.4)
**Spielversion:** v0.9.4 („BLOOD NOBILITY UPDATE“, Paket 1 des Blutadel-Konzepts)

**Neu – Champions sichtbar und aktiv (alle Stufen)**
- Gerüst in `js/affixes.js`: Fähigkeit `act` je Affix, `affixTick` (Abklingzeit, Reichweite, Ankündigung im Zustand `cast`, Kanalisierung `channel`), `affixPreHit` / `affixPostHit` in `hitEnemy`
- Konter: Tritt oder Erdspalter brechen die Ankündigung (0,6 s Taumeln, Abklingzeit neu, Zähler `affixBreaks`); Hiebe lassen ihn dabei nicht taumeln
- Affix-Token je Stufe 1 / 2 / 3 (`waves.affixTokens`), Normal mild (`affixCd` 1,5, `affixTele` 1,2)
- Neun Fähigkeiten: Blutsog, Racheglut, Hechtsprung, nachwachsende Platten, Ruf der Brut, Glutwurf, Schattenschritt, Schlachtruf (+1 Angriffs-Token über `g.rallyT`), Dornenhülle
- Passive Änderungen: Vampirisch heilt am Restschaden geblockter Hiebe, Beschwörer löst auch durch Blutung aus, Brennend glüht im Stand, Gebieter schützt im Ring (15 %) und hinterlässt „führungslos“, Stachelhaut auch beim Wirbel und mit 2 + 5 % Schaden, Plattenbruch lässt taumeln
- Darstellung: Affix-Siegel statt Namenszeile, Bodenring, Verkündung beim Erscheinen, Glyphe mit Name und Balken, Blutband, Dornenhülle, Glutwurf-Ziel, gestrichelter Gebieter-Ring; Töne `Sfx.affixCast` / `Sfx.affixBreak`
- Ruhmestat `interrupter` (Kampfkunst, Silber, 50 Unterbrechungen) – jetzt 81 Taten (Gold-Palette bleibt bei 35, Anpassung in Paket 9)
- Version 0.9.4, neue Chronik-Gruppe „BLOOD NOBILITY“, README beide Teile

---

## `blutadel-messung`

**Status:** gemergt am 05.12.2026 (v0.9.3)
**Spielversion:** v0.9.3 (Paket 0 des Blutadel-Konzepts, technisch: keine Erhöhung, kein Chronik-Eintrag)

**Neu – Blutmaß (Messung, noch ohne Wirkung)**
- `js/might.js`: Blutmaß P = Segen-Stufen (seltene doppelt) + Warenstufen + (Lebensmaximum − Startwert) / 20; Erwartung P_ref je Stufe, Kreis und Welle (Arbeitswerte Hart 40, Albtraum 70, +1,2 je Welle, Abstieg ab Kreis II +30 je Kreis); Faktoren für Wellen und Bosse mit Deckel, nie unter 1 – werden noch **nicht** angewandt
- Messung bei jedem Wellen- und Bossstart (`g.might`); mit `?dev=1` Protokoll in `baalbarian.might` (Ringpuffer) und Konsolenzeile `[might]`
- Dev-Menü: neuer Reiter „Blutmaß“ mit P (aufgeschlüsselt), P_ref, Überschuss, Faktoren, Export des Protokolls als JSON und Leeren
- Testparameter `?might=N` setzt P fest (Testlauf)

---

## `bugfix-v0.9.3`

**Status:** gemergt am 05.12.2026 (v0.9.3)
**Spielversion:** v0.9.3 (reine Bugfixes, keine Erhöhung, kein Chronik-Eintrag; Prüfbericht `docs/bugbericht.md`, 73 Befunde)

**Behoben – Monster und Bosse**
- Champions-Nacht im Albtraum wieder 40 % statt 50 % (`NG_PLUS[2].waves.champCount`); Champions nicht mehr ×1,18 größer in Fläche und Reichweite als ihr Sprite
- Neuer Trait-Hook `holdState`: Betäuben/Taumeln bricht Knochenhaufen, aufgeblähten Seuchenkoloss und letzten Ansturm nicht mehr ab
- Schattenbarbar fällt nicht mehr aus: liegt in Welle 4 ein Duell, Kopfgeld oder Nebel, geht das Ereignis zurück in den Beutel (`shadowLast`)
- Kriegstrommler: Trommelzähler setzt bei anderen Angriffen zurück; Ghul beim Fressen in richtiger Größe; Bodenwelle trifft an der gezeichneten Stelle
- Wetzstein wirkt bei allen Bossen; Pfeile im Flug verfallen beim Bosstod; Gefolge erscheint nicht mehr hinter Ignareths Wand oder dem Blutgötzen
- Azhuls Sarg sperrt nur offen oder in Bewegung; Rattenteppich kehrt beim Phasenwechsel zum Rattenkönig zurück
- Hitboxen nachgemessen: Vharog je Haltung (Knochenschild), Ignareths Kopf, Spinnenkönigin je Blickrichtung, Draugmar und Baal eigene Trefferhöhe, Schildträger-Reichweiten 40–60; Ulgroths Kadaver mit eigener Trittbreite und auf den Boden gehoben

**Behoben – Barbaren**
- NG+-Erbe überträgt keine Barbarenwaren und -segen mehr auf andere Barbaren
- Meisterschafts-Marken der beiden Runenstein-Läufe fallen nicht mehr heraus (keine doppelten EP)
- Palettenwahl per ↑/↓ überspringt gesperrte; Status zeigt Fluchbruch, Blutung (mit Dauer) und Raserei mit Waren und Narben
- Rhazkas Raserei zählt über die Combo-Obergrenze hinaus; Schattenöl verlängert die Unverwundbarkeit der Rolle; Blutung am Boss zählt nicht als Combo-Treffer
- Eiserner Wille: Untergrenze gilt nach dem Gurt; Sturmschritt wirkt auch bei Wirbeltreffern am Boss, Bohrwirbel am Boss mit fester Reichweite

**Behoben – Abstieg und Spielfluss**
- Kreis-Banner sofort beim Durchschreiten des Tors; Game Over zeigt den Abstiegsrekord; Speichern & Beenden nennt „Endloser Abstieg“
- Tiefe aus der Statistik bleibt nach „Ruhmestaten zurücksetzen“ (Palette Abgrund, Siegel, Glut-Rahmen); Kachel „Endloser Abstieg“ offen bei vorhandenem Abstieg
- Import aktualisiert den Abstiegsrekord; `?endless=1` nur beim ersten Lauf; Wahres Ende nur mit gültigem Wert; Gold-Hinweis nicht im Übungslauf gespeichert
- Status im Abstieg: gezahlte Zehnte, Flüche als „Fluch“ statt „verdorbener Segen“

**Behoben – Texte und Anzeige**
- Banner übersetzen sich beim Sprachwechsel neu (`pushBanner` mit `make`)
- Layout: Narbenzeile, lange Bossnamen, römische Ziffer der Abgrund-Tafel, Objektnamen am Bildrand, verdorbene Karte, versiegelter Zehnt, Tat-Plakette bei Aufstieg
- Händler im Abstieg nennt Kreis statt NG+; Pixelschrift mit ▲ ^ ` ´; Tastennamen (ß, Bild↑/↓, Pos1, Ende, Einfg, Tottasten)
- Spoiler aus Sage und Chronik entfernt; einheitliche EN-Schreibungen (Earthsplitter, Night of Ash, Ashen Dream, typografische Apostrophe); Texte zu Heilung, Fluchbrecher, „Keine Asche steigt“, Eiserner Wille, Schildwall, Trommelspruch
- README (DE/EN) und FEATURES (DE/EN) an den Stand angeglichen; FEATURES um Abstieg, Meisterschaft, Ruhmestaten, Buch der Gefallenen und Stimmen ergänzt

---
## `stimmen-der-nacht`

**Status:** gemergt am 05.12.2026 (v0.9.3)
**Spielversion:** v0.9.3 „Die Vier erheben die Stimme“ (v0.9.2 „Sagen der gefallenen Reiche“, v0.9.1 „Stimmen der Nacht“; Paket (a) war reiner Text-Feinschliff ohne Erhöhung; Konzept `docs/stimmen-der-nacht.md`)

**Neu (Paket d, v0.9.3)**
- Barks der Barbaren: ein Satz über der Figur zu vier Anlässen – Herr gefallen (`boss`), Reich zum ersten Mal mit diesem Barbaren (`realm`), dem Tod entronnen (`revive`), Kreistor durchschritten (`circle`)
- `bark(kind)` / `updateBark(dt)` in `js/game.js` (`g.bark = { key, i, t, wait }`, `BARK`), Auslöser in `realmXp`, `bossCleared`, `circleCleared`, `passGate` und `cheatDeath` (`js/combat.js`); `drawBark` in `js/render.js`
- Wartet auf Banner und Boss, nur im Zustand PLAYING, verfällt nach 12 s; im Bosskampf kein `revive`-Bark; ein neuer Bark ersetzt einen wartenden
- Texte `bark.<held>.<anlass>`: je drei Zeilen, höchstens 40 Zeichen, reihum über `rotaNext`; dazu `bark.<held>.home` für das Heimatreich (`BARK_HOME`: Ruinen, Feld, Moor, Stollen) und `bark.quote` – 52 Zeilen je Sprache
- Abweichungen vom Konzept: mitwandernder Text statt `fxText`; Heimat-Satz zusätzlich; „einmal je Reich und Barbar“ über den Meisterschafts-Merker (`realmXp`) statt eines eigenen, daher nicht in Testläufen
- Chronik-Eintrag 0.9.3, README-Versionsverlauf in beiden Teilen

**Neu (Paket c, v0.9.2)**
- Neunter Reiter „SAGEN“ im Buch der Gefallenen (`STATS_TABS`, `table: 'lore'`), 15 Seiten: je Reich eine, dann „Die Vier“ und „Der Abgrund“ (`lorePages()`); Blättern wie im Bestiarium
- Freischaltung ohne neuen Speicher über `Lore` in `js/stats.js` (liest `Stats.data`): Reich ab Betreten (Ruinen immer), Gegner wie im Bestiarium, Name des Herrn ab der ersten Begegnung, seine Sage ab dem ersten Sieg, Barbar ab dem ersten Lauf, Abgrund ab dem ersten Abstieg und Kreis II, IV, VIII (`LORE_ABYSS`)
- `drawStatsLore` in `js/render.js`: Reichsseite zweispaltig (links Sage und Herr, rechts „Seine Horde“), Barbaren im 2×2-Raster, Abgrund in vier Absätzen; Verdecktes als `???` bzw. `lore.veiled` / `lore.lordVeiled`
- Texte: 86 Einträge je Sprache (`lore.realm.*` 13, `lore.foe.*` 52, `lore.boss.*` 13, `lore.hero.*` 4, `lore.abyss.1–4`), dazu Überschriften `lore.lord`, `lore.horde`, `lore.heroes`, `lore.abyss` und `stats.tab.lore`
- Kanon festgelegt: roter Mond = Baals offenes Auge; unter dem Thron liegen ältere Höllen; jeder Barbar stammt aus einem gefallenen Reich (Ruinen, Feld, Moor, Stollen)
- Abweichung vom Konzept: Die Seite „Der Abgrund“ ist immer da (15 feste Seiten) und bleibt bis zum ersten Abstieg verhüllt, statt erst dann zu erscheinen
- Chronik-Eintrag 0.9.2, README (Versionsverlauf, Reiterliste „neun Reiter“) in beiden Teilen

**Neu (Paket b, v0.9.1)**
- Sprüche je Stufe: `lines.<reich>.ash` / `.dream`, je Reich 3, in den Ruinen 4 (80 je Sprache); `waveLines()` wählt über `runTier().look`, der Aschentraum zieht aus beiden Listen
- `waveHint`: ab `look >= 1` (Hart, Albtraum, Abstieg ab Kreis II) keine Lernhinweise in den Ruinen, sonst nur der erste je Reich; Abschnittswellen 2 und 3 zeigen Sprüche. `hint.9` entfällt dort ebenfalls
- `rotaNext(pool, n)` in `js/waves.js`: Zeilen reihum statt `n % length`, ohne Zufall, Startpunkt aus `Stats.data.c.runs`; gilt auch auf Normal
- Zeile im Todesbild: `pickOverLine()` in `endRun` → `g.overLine = { key, i }`, gezeichnet in `drawGameOver` bei y 186; Vorräte `over.lines.<reich>` (2 je Reich), `over.lines.abyss` (4), `over.tips` (9), `over.tips.endless` (3); bei Aufgabe nur Tipps
- Händler: `merchantGreets()` in `js/shop.js` mischt `shop.greet` mit `shop.greet.<reich>` (am Kreistor `.gate`) und `.ash` / `.dream` (über `lookTier().look`), Reich und Stufe doppelt gewichtet
- Chronik-Eintrag 0.9.1 in der Gruppe „Endless Descent“, README-Versionsverlauf in beiden Teilen

**Geändert (Paket a)**
- Feinschliff an 22 Flavor-Zeilen in `js/i18n.js` (15 deutsch, 21 englisch), keine neuen Schlüssel, keine Mechanik
- Leitwort „Hunger“ bleibt nur bei Vharog; Finsterwald, Blutgötze, Moor-Ankündigung, Rattenkönig, Friedhof und Feld bekommen eigene Bilder
- Neue Untertitel für Schwarze Stollen, Krähenfriedhof und Höllengemäuer; neue Sprüche in Ruinen (2), Frostpass (1) und Hölle (2); Runenstein-Hinweis
- Nur Englisch neu gefasst: je ein Spruch Wrackküste und Drachenhort, ein Kreisbanner, Untertitel und Siegzeile des Gruftkönigs, je eine Zeile im Storybild „Baals Traum“ und im Thron-Epilog

**Behoben**
- Malakar: die weißen Kugeln wurden für Grakhul mit jedem Wechsel schneller (sein Rückschlag-Bonus floss ins nächste Zuspiel ein); jetzt kommen sie bei allen Barbaren gleich schnell zurück

---

## `endlos-abstieg`

**Status:** gemergt am 05.12.2026 (v0.9.0)
**Spielversion:** v0.9.0 „Endless Descent“ (Banderole „ENDLESS DESCENT UPDATE“, neue Chronik-Gruppe; Konzept `docs/endlos-modus.md`)

**Neu**
- Endloser Abstieg als zweite Spielart neben der Blutarena: Kreise zu je 25 Wellen und fünf Herren, nach Baal ein tieferer Kreis mit neuer Reichsfolge; gewertet wird die durchgehende Welle (`absWave()`), intern bleibt `g.wave` die Welle im Kreis
- `js/config.js`: `ENDLESS` (Zuwachs je Kreis ab IV, Regelwerke, Zehnt, Kreisbonus, EP-Faktor), `circleTier(c)` (Kreis I–III = Normal/Hart/Albtraum, ab IV Asche/Traum im Wechsel, ab VIII Aschentraum), `runTier()`/`runAi()`/`lookTier()`, `tierRow()`, `roman()`
- Neue Felder je Stufe: `unchain` (Entfesselt, im Abstieg ab Kreis III auch in Asche-Kreisen), `look` (Gesicht 0–3), `music` (Tempo ab IV), `retinue` (Gefolge ab IV), `waves.omenAll` (Doppeltes Omen in jedem Reich), `waves.ruinEvents` (Ereignisse in den Ruinen ab II)
- Baal ist nicht das Ende: `circleCleared` (Thron-Banner, Kreisbonus 10.000 × Kreis, EP für Baals Sturz je Kreis, seltene Segenswahl) → `descend` (Händler und rot glühendes Tor in die Ruinen, Runenstein) → `circleBanner` beim Durchschreiten
- Gefolge ab Kreis IV: zwei Krieger aus dem Reich des Herrn zu Kampfbeginn; Ulgroth, Rattenkönig und Baal stattdessen +10 % Tempo
- Aschentraum: `TIER_FX[3]` (schwarze Asche, Wetterleuchten, Blutnebel, Herzschlag), Musik einen Halbton tiefer und verstimmt, Reichsthemen ab Kreis IV schneller
- Hauptmenü: Kachel offen nach dem ersten Sieg über Baal (Buch der Gefallenen), Zeile mit Rekord (`baalbarian.endless.best`); mit Runenstein Zwischenwahl „Abstieg fortsetzen / Neuer Abstieg“ (Zustand `DESCENT`)
- Eigener Runenstein `baalbarian.checkpoint.endless` (Kreis, `circleGate`); Kachel „Fortsetzen“ und Titelzeile bleiben bei der Blutarena, auf der Abstiegs-Kachel steht dessen Runenstein
- EP-Kreisfaktor (`xpTier`): I ×1 · II ×1,5 · III ×2 · +0,25 je Kreis bis ×4
- Testparameter `?endless=1`, `?circle=N` (mit `?wave=` die Welle im Kreis)
- Fluchwahl am Kreistor („Baals Tribut“, `openCursePick`/`chooseCurse`, Kartenbild der verdorbenen Segen): drei Flüche oder Baals Zehnt (Lebensmaximum −15 %, versiegelt unter 40 % des Startwerts `mods.hpStart`, Zähler `mods.tithes`); Knochenwürfel/Ahnenschädel ziehen neu
- Fluchstufen: `mods.curses[id]` = 1 oder 2 (verschärft, sobald alle zehn getragen werden), `curseV(id)` rechnet die Wirkung je Stufe; Fluchbrecher senkt eine Stufe
- Punktefaktor im Abstieg: +20 % je getragener Fluchstufe (`addScore`)
- Abgrundsegen (selten, stapelbar, je Kreis einmal, `mods.abyssAt`): Abgrundmal (+10 % Schaden), Seelenpanzer (−8 % erlittener Schaden), Ewiges Blut (+25 Leben), Gierschlund (+20 % Gold); füllen die seltene Wahl, wenn sonst nichts übrig ist
- Statistik-Zähler `descents`, `endlessBaal`, `cursesBorne`, `tithes`, `abyssBoons`, Bestwerte `endlessWave`, `endlessCircle`
- Ruhmeshalle mit zwei Reitern „Blutarena“ / „Abgrund“ (←/→, Tab, LB/RB, Klick; nach einem Abstieg die Abgrund-Tafel): eigene Liste `baalbarian.scores.endless` (`Scores.endless`, `Scores.of(mode)`), Spalten Welle (durchgehend), Pfad des tiefsten Kreises, Kreis (römisch), Flüche · Zehnte; ab Kreis V glimmender Rahmen (Blutviolett, ab VIII Glut)
- Export-Dateiformat `version: 6` mit `endless`; ältere Dateien gehen nur in die Blutarena
- Buch der Gefallenen: Block „Abstieg“ (im Reiter NG+, in der Chronik reicht der Platz nicht), Abgrundsegen im Reiter Beute; Gruppen können `show` tragen
- Ruhmestaten-Gruppe „Der Abgrund“ (zehnter Reiter, verhüllt samt Zählung, bis ein Abstieg geendet hat: `deedCats()`): Hinab, Tiefer Kreis, Abgrundgänger (Beiname), Hundert Wellen, Dreimal gestürzt, Gezeichnet vom Abgrund, Ungebrochen, Kein Zehnt, Kartograf der Tiefe; neue Ereignisse `circle`, `circleCleared`, `tithe`, `curseBroken`; Laufzustand `baal`, `broke`, `tithed` im Runenstein; vier neue Pixel-Symbole
- Lohn der Tiefe (`DEPTH_REWARD`, tiefster Kreis `deep` in `baalbarian.deeds`, mit Export und Import): Abgrund-Siegel mit römischer Ziffer im Titelbild (ab V), Palette „Abgrund“ für alle vier Barbaren (ab VI, acht neue Bögen `*-abyss*.png` aus `tools/sprite-generator.js`, Sperr-Hinweis `palette.lockedAbyss`)
- v0.9.0: `GAME_VERSION`, Banderole, Chronik-Gruppe „ENDLESS DESCENT“, README beide Teile (Abschnitt „Endloser Abstieg“, Menüs, Meisterschaft, Ruhmestaten, Runenstein, Ruhmeshalle, Versionsverlauf)

**Geändert**
- Alle Stufenabfragen lesen `runTier()` statt `ngOf(g.ng)`; Optik, Musik und Donner/Herzschlag lesen `look` statt `g.ng`; `ngLevel()` liefert im Abstieg Kreis − 1 ohne Deckel
- Baals letzte Gestalt: der Schattenbarbar nur in Baals Traum (`N.dream`), Entfesselt über `N.unchain`
- Punkte und Gold je Kill wachsen mit der durchgehenden Welle; HUD, Banner, Pause, Status und Game Over zeigen Kreis und durchgehende Welle (`tierName()`)
- Ruinen ab Kreis II ohne Lernhinweise
- Traumfänger nur, wenn Baals Traum gilt; gesperrte Höllenwaren nennen im Abstieg den Kreis
- Viele Stufen (tiefe Kreise, Abgrundsegen) stehen in Segenskarte, Status und Laden als Zahl statt als Kästchen (`STACK_BOXES`)
- Texte von Verfluchtes Gold und Dunkle Omen mit Zahl (verschärft dreifach)
- Meisterschaft: Hochwassermarken je Lauf (`credits`, die letzten acht) statt nur eines Platzes – behebt doppelt gutgeschriebene EP, wenn ein älterer Lauf am Runenstein fortgesetzt wird
- Ruhmestaten: Geizkragen, Asket, Verdorben bis ins Mark und Wanderer ohne Wiederkehr zählen nur in der Blutarena; die Trophäe im Titelbild verlangt nur die Gold-Taten der Blutarena; Abzeichen unter dem Logo (wahres Ende, Trophäe, Siegel) als zentrierte Reihe
- Im Abstieg zeigt das HUD den Rekord der Abgrund-Tafel; „Fortschritt zurücksetzen“ löscht auch Abgrund-Tafel, Abstiegs-Runenstein und -Rekord

---

## `prop-avoid-fix`

**Status:** gemergt am 04.12.2026 (v0.8.14)
**Spielversion:** v0.8.14 (Bugfix, keine Erhöhung)

**Geändert**
- `propAvoid` (`js/arena.js`): Schützen und Wächter blieben vor Treibsand, Hecke, Scheiterhaufen, Tümpel, Eis und Lavaspalte hängen, weil nur `hasToken` durchließ – das Token holen sie sich aber erst in Schlagweite. Jetzt läuft auch durch, wer vorrückt (`pressing`)
- Liegt das Objekt zwischen Gegner und Barbar, zögert er höchstens `PROP.avoidWait` (1,5 s) und geht dann hindurch (`e.avoidT`); wer vom Barbaren zurückweicht, bleibt weiter davor stehen
- `propAvoid` bekommt `dt` (Aufruf in `js/entities.js`)

---

## `ruhmestaten`

**Status:** gemergt am 04.12.2026 (v0.8.14)
**Spielversion:** v0.8.14

**Neu**
- `js/deeds.js` (nach `stats.js`): 71 Taten in 9 Gruppen (Bronze 13 / Silber 36 / Gold 22), Speicher `baalbarian.deeds` (`done`, `retro`, `title`); Zähler-Taten lesen `Stats.data` (`Deeds.check` aus `Stats.add`/`max`/…), Ereignis-Taten über `Deeds.on(...)` aus Kampf, Bossen, Händler, Segenswahl, Arena-Objekten, Schattenbarbar, Fallen; Laufzustand `g.deedRun` im Runenstein (`Deeds.saveRun`/`resume`, Tod verwirkt Askese und Ketten)
- Zustand `DEEDS` (Kachel im Hauptmenü nach dem ersten Lauf, auch aus der Pause): Reiter je Gruppe, 8 Zeilen, Verhüllung (Boss nie bekämpft, NG+-Stufe nicht erreicht, Geheimnis mit Andeutung), Beiname per Enter/Klick
- HUD-Plakette `g.deedPop` (nach `g.mxUp`), `Sfx.deed(rank)` (auch in `tools/sfx-export.html`), Zeile „Neue Ruhmestaten“ auf Game Over und Sieg, Trophäe im Titelbild bei allen Gold-Taten
- Paletten `bone` (Tat `nightmare`) und `gold` (35 Taten) in `Mastery.PALETTES`; 16 Bögen `*-bone*.png`/`*-gold*.png` aus dem Sprite-Generator, Manifest nachgezogen
- 12 neue Symbole `d*` in `ICONS`; Zähler `kicksBack` in der Statistik
- Beiname `title` in Ruhmeshallen-Einträgen; Export `version: 5` mit `deeds`, Import mit `Deeds.merge`
- „Ruhmestaten zurücksetzen“ im Zurücksetzen-Menü; Dev-Reiter „Taten“ (Tat auslösen, alle zurücksetzen)
- Texte `deeds.*`, `deed.*`, Paletten, Dev, Zurücksetzen (de/en)

**Geändert**
- Kachel Ruhmestaten nicht mehr „BALD“; `tile()` in `js/menu.js` lässt `desc` überschreiben
- Version, Chronik (de/en), README (neuer Abschnitt Ruhmestaten/Deeds)

---

## `kampfweise-link`

**Status:** gemergt am 04.12.2026 (v0.8.13)
**Spielversion:** v0.8.13

**Neu**
- Link „i Kampfweise“ unten auf jeder Karte der Barbarenwahl (`drawSelectInfoLink` in `js/render.js`, Trefferfläche `heroInfoCard`); Klick öffnet `HEROINFO` für genau diesen Barbaren, ohne ihn zu bestätigen (`updateSelect` in `js/game.js` prüft den Link vor dem Kartenklick)
- Text `select.info` (de/en)

**Geändert**
- Raster der Auswahlkarten 8 px nach oben (Porträt-Fuß 204 … Werte 322/336/350, Link 366)
- Version, Chronik (de/en), README

---

## `grad-im-lauf`

**Status:** gemergt am 04.12.2026 (v0.8.12)
**Spielversion:** v0.8.12

**Neu**
- `Mastery.live(hero, runId, runXp)` und `Mastery.progressOf(xp)` in `js/mastery.js`: Stand mitten im Lauf wie bei `credit`, nur ohne Speichern (Hochwassermarke gegen doppelte Runenstein-EP)
- `masteryLiveTick`/`masteryLiveSync` in `js/game.js` (`g.mxLive`, `g.mxStarsLive`, `g.mxUp`): erkennt Aufstieg und neue Ruhmessterne im Lauf, Klang + Fließtext; Sync bei Laufbeginn, Runenstein und nach der Abrechnung
- HUD: Erfahrungsleiste unter der Energieleiste (Symbol `hudXp`), Vorratszeile 10 px tiefer; Aufstiegs-Meldung unter den Vorräten; Wappen zeigt den Live-Grad mit goldenem Winkel
- Texte `hud.rankUp*`, `hud.starUp*` (de/en)

**Geändert**
- Narben bleiben eingefroren (`g.mxLv`), Abrechnung unverändert
- Version, Chronik (de/en), README

---

## `intro-musik`

**Status:** gemergt am 04.12.2026 (v0.8.11)
**Spielversion:** v0.8.11

**Neu**
- Eigenes Musikthema `story.intro` (`TRACKS` in `js/audio.js`) fürs Storybild nach der Barbarenwahl: a-phrygisch, 56 BPM, ein Takt ≈ eine Zeile
- Schicht = Seite des Storybilds (`musicState` in `js/game.js`): Herzschlag/Bass/Chor → Tremolo/Glocke → Halbton-Melodie/Tomwirbel → Nebelhörner → Bläser, hoher Chor, Kriegstrommeln
- Optionales Feld `fade` an Themen (Einblendzeit in `setTrack`), Vorspiel setzt mit 0,3 s ein
- Musik-Export: Name „Vorspiel: Der rote Mond“ / „Overture: The Red Moon“

**Geändert**
- Version, Chronik (de/en), README

---

## `hauptmenue-kacheln`

**Status:** gemergt am 04.12.2026 (v0.8.10)
**Spielversion:** v0.8.10

**Neu**
- Hauptmenü als Kacheln: oben Modi (Fortsetzen, Blutarena, Blutsaga, Endloser Abstieg), unten Menüs (Ruhmeshalle, Ruhmestaten, Meisterschaft, Statistik, Optionen); `drawTiles`/`drawTile` in `js/render.js`, `tileNav` in `js/menu.js`
- Menü-Reihe mit fester Kachelbreite (`tw: 92`) mittig, damit die Barbaren der Titel-Szene frei stehen
- 10 neue Pixel-Symbole (`menu…`, `lock`) mit durchsichtigen Lücken, graue Palette `ICON_PAL_GREY`, `icon()` mit optionaler Palette
- Optionen: neuer Punkt „Steuerung …“ (`opt.controls`, `openControls('OPTIONS')`, Herkunft über `controlsOrigin()`); Optionsfenster setzt ab 12 Punkten enger
- Gesperrte Kacheln (`locked`, `lockKey`): wählbar, nicht aktivierbar (Verweigert-Ton + Toast); kommende Modi mit Banderole „BALD“
- Beschreibungszeile unter den Kacheln (`tile.<id>.desc` bzw. Freischalt-Bedingung)

**Geändert**
- Der 2.0-Modus heißt „Blutsaga“ / „Blood Saga“ statt „Der Abstieg“ (Kachel `saga`, Symbol `menuSaga`, Konzept `docs/baalbarian-2.md` lokal nachgezogen)
- Kacheln durchscheinend: nur Tintenrand, Innenfläche leicht getönt, Beschriftungen mit dunklem Schein
- „Kampf beginnen“ heißt als Kachel „Blutarena“; Kacheln ohne Untertitel, kompakter (Modus-Reihe 560 px breit, 84 hoch, Titel groß; Menü-Kacheln 82 × 60)
- Meisterschaft und Statistik bleiben sichtbar (ausgegraut), statt bis zur Freischaltung zu fehlen
- Steuerung nicht mehr im Hauptmenü, sondern in den Optionen (in der Pause weiterhin direkt)
- Navigation im Hauptmenü zweidimensional (←/→ in der Reihe, ↑/↓ zur nächstliegenden Kachel der anderen Reihe)
- Texte (de/en, `menu.start`/`menu.mastery`/`menu.stats`/`menu.continue` durch `tile.*` ersetzt), Hinweiszeile, Chronik, README

---

## `haendler-auslage`

**Status:** gemergt am 03.12.2026 (v0.8.9)
**Spielversion:** v0.8.9

**Neu**
- Wechselnde Auslage: je Besuch nur eine Auswahl je Reiter (Vorräte 6, Rüstzeug 5, Arkana 5, Höllenwaren 5); Grundwaren immer, Stammware ×2, letzte Auslage ×0,5 (`Shop.rollStock`, `SHOP_ROLL`)
- Knochenwürfel im Laden: einmal je Besuch neue Auslage (R / RB / Klick)
- 26 neue Waren: 5 Vorräte, 4 Rüstzeug, 4 Arkana, 8 Barbarenwaren (je 2, nur für den eigenen Barbaren), 5 Höllenwaren (Erdungsrune und Aschenurne nur in Hart, Wucherbrief, Fluchbrecher, Traumfänger)
- Auslage im Runenstein (`stock`, `shopRerolled`); Schuld des Wucherbriefs in `p.mods.debt`
- Entwicklermodus: volles Sortiment, neue Auslage

**Geändert**
- Wirbelkette (Text für Rhazka), Sturmrune (Vesh'kar: Sog-Reichweite), Bebenstein (am Minimum doppelter Schaden), Bärenherz (+30 in NG+), Höllenwaren der Hart-Stufe in Albtraum +25 %
- Ahnenschädel: statt vierter Segenskarte (passt nicht in 960 px) ein freier Wurf je Segenswahl
- Behoben: Untergrenzen für Eisenarmschienen und Wolfsläufe, Bossgold und Ei beachten Geierkralle/Krähenmünze
- Texte (de/en), Icons, Chronik, README

---

## `rattenkoenig-mantel`

**Status:** gemergt am 03.12.2026 (v0.8.8)
**Spielversion:** v0.8.8 (als v0.8.7 entwickelt; weil `arena-objekte` zuerst gemergt wurde, beim Merge auf v0.8.8 gezogen – die Commits im Branch nennen noch v0.8.7)

**Neu**
- Rattenkönig: Mantel aus Ratten – im vollen Mantel unverwundbar (höchstens ein Angriff, dann der Teppich), die Größe des Königs folgt dem Mantel, ein Schein zeigt den offenen König
- Rattenteppich als eigene Gefahr `ratcarpet`: läuft zur Wand, kehrt zurück und lässt den König wieder wachsen; solange er fehlt, ist der König offen
- Teppich zerquetschen mit Erdspalter, Erdriss, Wirbel, Seelensog und brennendem Bannkreis; danach kein weiterer Teppich, nach höchstens 3 s ruft der König neue Ratten (im Ruf unverwundbar, am Ende ein Rattenschwall)
- Schmerzgrenze je Fenster: nach 6,5 % seines Lebens (frühestens dem zweiten Treffer) hetzt der Teppich heim, nach 17 % ruft er sofort
- Nachzügler: schließt sich der Mantel, bleiben Pestratten übrig (eine nach heimgekehrtem Teppich, frühestens 4 s nach der letzten; nach dem Ruf bis zu zwei; höchstens zwei am Leben, in Phase 2 eine) – Ziele im geschlossenen Mantel und Wut für den Wirbel
- Phase 2: ein Duell zur Zeit – nur der König am Zug greift an und ist offen, der andere lauert im Mantel; der Zug wechselt erst im vollen Mantel

**Geändert**
- Keine abgeschlagenen Ratten und keine Heilung je Ratte mehr
- Wälzen endet hinter dem Barbaren statt an der Wand; von der Wand rückt er zur Mitte
- Vereinigung nach vier Zügen statt nach 10 s
- Erwacht: der Teppich wendet ohne Pause und kehrt doppelt so schnell zurück
- Trefferflächen am Sprite nachgemessen: Zonenhöhe je Haltung (aufgebäumt höher, geduckt und im Wälzen flacher), Zone im Biss nach vorn versetzt, Biss-Reichweite und -Höhe schrumpfen mit dem König, Ausrufezeichen sitzt über dem Kopf der Haltung
- Rattenteppich: der ganze Pulk trifft (nicht nur die Spitze), quillt nach und nach aus dem König und dreht beim Wenden auf der Stelle um; der Rückweg braucht Doppelsprung oder Sprung entgegen
- Texte (`boss.blight.tip`, neue `fx.*`), Chronik, README, FEATURES

---

## `arena-objekte`

**Status:** gemergt am 03.12.2026 (v0.8.7)
**Spielversion:** v0.8.7 (vor `rattenkoenig-mantel` gemergt und deshalb von v0.8.8 auf v0.8.7 gezogen; `rattenkoenig-mantel` geht damit auf v0.8.8)

**Neu**
- Auftritt zu Wellenbeginn: Objekte brechen nacheinander aus dem Boden (flache breiten sich aus), mit Grollen, Staub und Kameraruck (`propRise`, `propLand` in `js/arena.js`, `propRiseTf` in `js/render.js`); rein optisch

**Geändert**
- Platzierung (`rollProps`): erstes und zweites Objekt 150–280 px links und rechts neben dem Barbaren, weitere im Bild, notfalls in der Arena; 110 px Abstand zum Portalstreifen am Bildrand, 200 px untereinander. Vorher ≥ 300 px vom Barbaren → fast immer am Rand oder außerhalb des Bildes
- Ab Welle 2 statt 3; je Welle Normal 1–2, Hart 2, Albtraum 2–3 (vorher 1 / 1–2 / 2)
- Name über dem Objekt erst nach dem Auftritt, 4,5 s statt 3 s
- Chronik und README (DE/EN) nachgezogen

---

## `michel_sfx-enhancements`

**Status:** gemergt am 02.12.2026 (v0.8.6)
**Spielversion:** unverändert (reine Werkzeug-Änderungen)

**Neu**
- Neue Seite `tools/sfx-export.html`: alle Soundeffekte als Audiodateien exportieren (gerendert per `Sfx.renderSfx`)
- Gemeinsamer Code der Export-Seiten in `tools/export-common.js`
- Musik-Export kann jetzt OGG und MP3 (MP3 über `tools/vendor/lamejs`)
- Musik-Export: Fassung zum Anhören mit Ein- und Ausblenden
- Export-Seiten: Sortieren, Suche, Spalte für die Dateigröße, Download als ZIP (abbrechbar)
- Export-Seiten: Vorschau, Sprachumschalter (DE/EN), Ansicht für Smartphones

**Geändert**
- WAV-Dateien aus `assets/music/` aus dem Repo entfernt (das Spiel hat sie nie geladen)
- `.gitignore`: `assets/music/` und `assets/sfx/` werden nicht mehr eingecheckt
- `js/audio.js`: neue Funktion `renderSfx` für den Export; `ping()` lässt sich jetzt auch beim Export rendern. Auf das laufende Spiel hat beides keine Auswirkung
- `README.md`: Abschnitte zu den Export-Seiten

---

## `online`

**Status:** auf `origin` gelöscht (festgestellt am 02.12.2026); hatte keine eigenen Commits und stand auf dem alten Stand v0.6 (16.11.2026)
