# Baalbarian – Projektregeln

2D-Arena-Brawler, reines JavaScript auf einem Canvas, keine ES-Module und kein Build (muss per `file://` laufen). Skript-Reihenfolge steht in `index.html`.

## Versionsnummer (Pflicht)

- Einzige Quelle ist `GAME_VERSION` in `js/config.js` (ohne „v“, z. B. `'0.7.9'`). Angezeigt wird sie als Plakette am Titel-Logo (`drawVersionBadge` in `js/render.js`) und im Pausemenü, außerdem steht sie im Highscore-Export (`gameVersion`).
- Bei jeder **größeren Änderung** (neues Feature, neue Spielmechanik, neue Gegner/Modi, größere Überarbeitung von Optik oder Ton) um 0.0.1 erhöhen: v0.7.9 → v0.7.10 → … Ein neues, benanntes Großupdate darf auf die nächste Nebenversion springen (v0.8.0). Bis v1.0 soll Luft bleiben: nicht ohne Not springen. Reine Bugfixes, Balancing-Feinschliff und Textkorrekturen erhöhen die Version nicht.
- Beim Erhöhen die Zeile „Aktuelle Version“ / „Current version“ in **beiden** Teilen der `README.md` mitziehen, im Abschnitt „Versionsverlauf“ / „Version history“ (beide Teile) oben einen Eintrag mit den neuen Features ergänzen und die neue Version in der Commit-Nachricht nennen, z. B. „Neuer Bossgegner (v0.7.10)“.
- Außerdem die spielinterne **Chronik der Versionen** (Klick auf die Plakette, Taste N) nachziehen: in `changelog.entries` (`js/i18n.js`, `I18N.de` **und** `I18N.en`) oben einen Eintrag `[Version, Titel, [kurze Punkte …]]` in der Gruppe des aktuellen Updates ergänzen. Die Chronik ist vom Titel aus lesbar, also **spoilerfrei**: keine Boss-Namen (stattdessen „der Herr des Frostpasses“ o. ä.), keine Lösungen oder Schwachstellen von Bossen, keine Wendungen im Bosskampf (Teilung, Echos, letzte Gestalt), keine Enden, keine versteckten Inhalte (Segen-Rezepte, Easter Eggs, Trugtore). Erlaubt sind Reiche, normale Gegner, Barbaren, Segen, Modi und Stufen sowie einfache Gegner-Konter. **Features** (Mechaniken, Gegner, Reiche, Barbaren, Segen, Modi) bekommen 3–5 kurze, spielnahe Punkte; **rein optische oder technische** Stände (Grafik, Ton, HUD, Menüs, die Chronik selbst) nur 1–2; Bugfixes („Behoben: …“) gar keine. In gemischten Ständen Optik/Ton zu höchstens einem Punkt zusammenfassen. Kein Markdown, keine Testparameter; bestehende Versionen nicht streichen oder zusammenlegen, damit man die Entwicklung nachvollziehen kann. Der Versionsverlauf in der README bleibt ausführlich (dort dürfen Details und Namen stehen). Ein neues benanntes Update bekommt eine eigene Gruppe `[Update-Name, Einleitungssatz, [Versionen …]]`. Die Konsole warnt, wenn die oberste Version nicht `GAME_VERSION` ist, eine Einleitung fehlt oder die Sprachen voneinander abweichen.
- Die Zählung wurde viermal nachträglich umgestellt: zuerst bei v0.6 (16 alte Stände zu v0.1–v0.6 gebündelt; Commits bis „Doppelsprung und Erdspalter (v1.6)“ tragen noch diese alte Nummer), dann bei v0.6.4 (die Zwischenstände v0.6–v1.4 nach Update-Namen zu v0.6.0–v0.6.4 gebündelt; Commits bis „Vharog: Zorn bei Treffern in den Rücken (v1.4)“ tragen noch die Zwischennummer), zuletzt bei v0.9.7 → v0.7.9 (alles eine Nebenversion tiefer, damit bis v1.0 Luft bleibt; Commits bis „Zerbrochene Reiche: Abgleich mit dem Konzept“ tragen noch die höhere Nummer), schließlich die Blutadel-Pakete: Die Commits „Champions erwachen: aktive Affix-Fähigkeiten (v0.9.4)“ bis „Ruhmestaten des Blutadels: Blutgold ab 46 Taten (v0.9.13)“ tragen v0.9.4–v0.9.13 und erscheinen in Chronik und README zusammen als ein Versionssprung v0.9.4. Maßgeblich ist der Versionsverlauf in der README.
- Ein Update kann einen Namen tragen (z. B. „SHOP FROM HELL UPDATE“ für v0.4.1): Schlüssel `title.update` in `js/i18n.js`, in `I18N.de` und `I18N.en`. Er erscheint als Banderole an der Versions-Plakette; ein leerer Text blendet sie aus. Beim nächsten Versionssprung den Namen anpassen oder leeren und ihn auch in die Überschrift des Versionsverlauf-Eintrags (README, beide Teile) übernehmen.
- Das Feld `version` im Highscore-Export ist die Version des Dateiformats und hat mit der Spielversion nichts zu tun.

## Branch-Übersicht (Pflicht)

- `BRANCHES.md` fasst pro Branch (eigene Überschrift) in kurzen Stichpunkten zusammen, was dort neu ist und was sich ändert, dazu Status und Spielversion. Nur Deutsch, da interne Notiz.
- Bei jedem **neuen Branch** oben einen Abschnitt anlegen; bei weiteren Commits im Branch die Stichpunkte nachziehen.
- Beim **Merge** nach `main` den Status auf „gemergt am TT.MM.JJJJ (vX.Y.Z)“ setzen; den Abschnitt nicht löschen, damit die Übersicht nachvollziehbar bleibt.

## Zweisprachig: Deutsch & Englisch (Pflicht)

Das Spiel ist vollständig auf Deutsch **und** Englisch spielbar (Umschalten mit `T`, gespeichert unter `baalbarian.lang`). **Standardsprache ist Englisch** (`en`): ohne gespeicherte Wahl startet das Spiel auf Englisch, unabhängig von der Browsersprache. Jede Erweiterung oder Änderung muss beide Sprachen berücksichtigen:

- **Kein sichtbarer Text im Code.** Alles, was Spieler sehen (HUD, Banner, Fließtexte per `fxText`, Toasts, Menüs, Tastenbeschriftungen, `aria-label`), läuft über `tr('schlüssel', { platzhalter })` aus `js/i18n.js`.
- **Neue Schlüssel immer in `I18N.de` und `I18N.en` anlegen**, in derselben Reihenfolge/Gruppe. Beim Laden warnt die Konsole (`[i18n] …`), wenn ein Schlüssel in einer Sprache fehlt – die Konsole muss frei von diesen Warnungen sein.
- Die Übersetzungsfunktion heißt `tr`, nicht `t` – `t` ist im Render-Code die Zeitvariable.
- Zahlen über `fmtInt(n)` bzw. `fmtDec1(n)` formatieren (Locale `de-DE` / `en-US`), nie `toFixed` + manuelles Komma.
- Listen (Wellen-Sprüche, Tastenleiste, Steuerungszeilen, Tipps) sind Arrays pro Sprache; Tasten stehen dort als Aktions-IDs (`[['special'], 'Wirbel']`) bzw. im Text als `{@aktion}` / `{#KEYS-id}` und werden passend zum Gerät beschriftet.
- Hinweiszeilen per `hint('schlüssel')`: Varianten `…Pad` (Controller) und `…Mouse` (Modus Tastatur + Maus) werden automatisch gewählt.
- Englische Texte sind meist länger: Layout (Panels, Tastenleiste, Banner) in **beiden** Sprachen im Browser prüfen.
- Ton der Texte: düster-episch; Englisch sinngemäß übersetzen, nicht wörtlich.
- Ausnahme Wirkungstexte (`shop.*.desc`, `boon.*.desc` / `.sum`, `curse.*.desc`, `haunt.*.desc`, `wager.*.desc`): knapp und sachlich, ohne Stimmungssätze. Wirkung mit Zahl zuerst, dann Bedingung, dann Grenze oder Ausnahme (z. B. „Wirkt nicht gegen Bosse.“). Zahlen kommen über `desc()` aus denselben Konstanten wie `apply()` (`WARE`, `GIFT`, `KIN`, `BOND`, `HAUNT` …), nie fest im Text. Ausgeben über `Shop.desc`, `Boons.desc` bzw. `hauntDesc`, damit Zusätze (`note`) und Varianten mitkommen.
- Neue Waren und Segen, die einen Wert ändern: Zeile in `STATUS_STATS` oder `PREVIEW_STATS` (`js/status.js`), damit die Wertvorschau in Laden und Segenswahl sie zeigt. Greift `apply()` über den Barbaren hinaus (Gold, Zustandswechsel, Heilung), braucht der Eintrag `preview: false`, denn die Vorschau ruft `apply()` an einer Kopie auf.
- Einheitliche Wörter: „Energie“ / „energy“ (nicht Wut, rage, fury), „Tötung“ (nicht Kill), „Lebensmaximum“ / “max health”.
- `README.md` hat einen deutschen und einen englischen Teil – Änderungen in beiden nachziehen (z. B. neue Tasten in beiden Tabellen).
- Code-Kommentare dürfen deutsch bleiben.
