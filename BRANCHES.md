# Branches – Übersicht

Kurzer Überblick, was in welchem Branch eingebaut oder geändert wird und was beim Mergen nach `main` hinzukommt. Neue Branches oben ergänzen; nach dem Merge den Status nachziehen.

---

## `michel_sfx-enhancements`

**Status:** offen, noch nicht nach `main` gemergt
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

## `online` (nur auf `origin`)

**Status:** keine eigenen Commits; steht auf dem alten Stand v0.6 (16.11.2026) und liegt 132 Commits hinter `main`
