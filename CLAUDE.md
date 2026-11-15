# Baalbarian – Projektregeln

2D-Arena-Brawler, reines JavaScript auf einem Canvas, keine ES-Module und kein Build (muss per `file://` laufen). Skript-Reihenfolge steht in `index.html`.

## Zweisprachig: Deutsch & Englisch (Pflicht)

Das Spiel ist vollständig auf Deutsch **und** Englisch spielbar (Umschalten mit `T`, gespeichert unter `baalbarian.lang`). Jede Erweiterung oder Änderung muss beide Sprachen berücksichtigen:

- **Kein sichtbarer Text im Code.** Alles, was Spieler sehen (HUD, Banner, Fließtexte per `fxText`, Toasts, Menüs, Tastenbeschriftungen, `aria-label`), läuft über `tr('schlüssel', { platzhalter })` aus `js/i18n.js`.
- **Neue Schlüssel immer in `I18N.de` und `I18N.en` anlegen**, in derselben Reihenfolge/Gruppe. Beim Laden warnt die Konsole (`[i18n] …`), wenn ein Schlüssel in einer Sprache fehlt – die Konsole muss frei von diesen Warnungen sein.
- Die Übersetzungsfunktion heißt `tr`, nicht `t` – `t` ist im Render-Code die Zeitvariable.
- Zahlen über `fmtInt(n)` bzw. `fmtDec1(n)` formatieren (Locale `de-DE` / `en-US`), nie `toFixed` + manuelles Komma.
- Listen (Wellen-Sprüche, Tastenleiste, Steuerungszeilen, Tipps) sind Arrays pro Sprache; die Leertaste heißt dort `'{space}'` und wird sprachabhängig beschriftet.
- Englische Texte sind meist länger: Layout (Panels, Tastenleiste, Banner) in **beiden** Sprachen im Browser prüfen.
- Ton der Texte: düster-episch; Englisch sinngemäß übersetzen, nicht wörtlich.
- `README.md` hat einen deutschen und einen englischen Teil – Änderungen in beiden nachziehen (z. B. neue Tasten in beiden Tabellen).
- Code-Kommentare dürfen deutsch bleiben.
