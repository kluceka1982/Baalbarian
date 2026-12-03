# Branches – Übersicht

Kurzer Überblick, was in welchem Branch eingebaut oder geändert wird und was beim Mergen nach `main` hinzukommt. Neue Branches oben ergänzen; nach dem Merge den Status nachziehen.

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
