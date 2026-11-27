# Baalbarian – Projektregeln

2D-Arena-Brawler, reines JavaScript auf einem Canvas, keine ES-Module und kein Build (muss per `file://` laufen). Skript-Reihenfolge steht in `index.html`.

## Versionsnummer (Pflicht)

- Einzige Quelle ist `GAME_VERSION` in `js/config.js` (ohne „v“, z. B. `'0.6.4'`). Angezeigt wird sie als Plakette am Titel-Logo (`drawVersionBadge` in `js/render.js`) und im Pausemenü, außerdem steht sie im Highscore-Export (`gameVersion`).
- Bei jeder **größeren Änderung** (neues Feature, neue Spielmechanik, neue Gegner/Modi, größere Überarbeitung von Optik oder Ton) um 0.0.1 erhöhen: v0.6.4 → v0.6.5 → … Ein neues, benanntes Großupdate darf auf die nächste Nebenversion springen (v0.7.0). Reine Bugfixes, Balancing-Feinschliff und Textkorrekturen erhöhen die Version nicht.
- Beim Erhöhen die Zeile „Aktuelle Version“ / „Current version“ in **beiden** Teilen der `README.md` mitziehen, im Abschnitt „Versionsverlauf“ / „Version history“ (beide Teile) oben einen Eintrag mit den neuen Features ergänzen und die neue Version in der Commit-Nachricht nennen, z. B. „Neuer Bossgegner (v0.6.5)“.
- Außerdem die spielinterne **Chronik der Versionen** (Klick auf die Plakette, Taste N) nachziehen: in `changelog.entries` (`js/i18n.js`, `I18N.de` **und** `I18N.en`) oben einen Eintrag `[Version, Titel, [kurze Punkte …]]` in der Gruppe des aktuellen Updates ergänzen. Die neueste Version bekommt 2–4 kurze Punkte; ältere Einträge schrittweise auf 1–2 Punkte kürzen, ab dem vorletzten Update nur noch die Titelzeile. Die Konsole warnt, wenn die oberste Version nicht `GAME_VERSION` ist oder die Sprachen voneinander abweichen.
- Die Zählung wurde zweimal nachträglich umgestellt: zuerst bei v0.6 (16 alte Stände zu v0.1–v0.6 gebündelt; Commits bis „Doppelsprung und Erdspalter (v1.6)“ tragen noch diese alte Nummer), dann bei v0.6.4 (die Zwischenstände v0.6–v1.4 nach Update-Namen zu v0.6.0–v0.6.4 gebündelt; Commits bis „Vharog: Zorn bei Treffern in den Rücken (v1.4)“ tragen noch die Zwischennummer). Maßgeblich ist der Versionsverlauf in der README.
- Ein Update kann einen Namen tragen (z. B. „SHOP FROM HELL UPDATE“ für v0.5): Schlüssel `title.update` in `js/i18n.js`, in `I18N.de` und `I18N.en`. Er erscheint als Banderole an der Versions-Plakette; ein leerer Text blendet sie aus. Beim nächsten Versionssprung den Namen anpassen oder leeren und ihn auch in die Überschrift des Versionsverlauf-Eintrags (README, beide Teile) übernehmen.
- Das Feld `version` im Highscore-Export ist die Version des Dateiformats und hat mit der Spielversion nichts zu tun.

## Zweisprachig: Deutsch & Englisch (Pflicht)

Das Spiel ist vollständig auf Deutsch **und** Englisch spielbar (Umschalten mit `T`, gespeichert unter `baalbarian.lang`). **Standardsprache ist Englisch** (`en`): ohne gespeicherte Wahl startet das Spiel auf Englisch, unabhängig von der Browsersprache. Jede Erweiterung oder Änderung muss beide Sprachen berücksichtigen:

- **Kein sichtbarer Text im Code.** Alles, was Spieler sehen (HUD, Banner, Fließtexte per `fxText`, Toasts, Menüs, Tastenbeschriftungen, `aria-label`), läuft über `tr('schlüssel', { platzhalter })` aus `js/i18n.js`.
- **Neue Schlüssel immer in `I18N.de` und `I18N.en` anlegen**, in derselben Reihenfolge/Gruppe. Beim Laden warnt die Konsole (`[i18n] …`), wenn ein Schlüssel in einer Sprache fehlt – die Konsole muss frei von diesen Warnungen sein.
- Die Übersetzungsfunktion heißt `tr`, nicht `t` – `t` ist im Render-Code die Zeitvariable.
- Zahlen über `fmtInt(n)` bzw. `fmtDec1(n)` formatieren (Locale `de-DE` / `en-US`), nie `toFixed` + manuelles Komma.
- Listen (Wellen-Sprüche, Tastenleiste, Steuerungszeilen, Tipps) sind Arrays pro Sprache; Tasten stehen dort als Aktions-IDs (`[['special'], 'Wirbel']`) bzw. im Text als `{@aktion}` / `{#KEYS-id}` und werden passend zum Gerät beschriftet.
- Hinweiszeilen per `hint('schlüssel')`: Varianten `…Touch` (Handy/Tablet), `…Pad` (Controller) und `…Mouse` werden automatisch gewählt. Neue Bedienhinweise brauchen eine `…Touch`-Fassung, wenn sie Tasten oder Klicks nennen; neue Kampfaktionen einen Eintrag in `TOUCH_BINDINGS` (`js/config.js`) und ggf. einen Knopf in `TOUCH.buttons`.
- Englische Texte sind meist länger: Layout (Panels, Tastenleiste, Banner) in **beiden** Sprachen im Browser prüfen.
- Ton der Texte: düster-episch; Englisch sinngemäß übersetzen, nicht wörtlich.
- `README.md` hat einen deutschen und einen englischen Teil – Änderungen in beiden nachziehen (z. B. neue Tasten in beiden Tabellen).
- Code-Kommentare dürfen deutsch bleiben.
