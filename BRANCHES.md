# Branches – Übersicht

Kurzer Überblick, was in welchem Branch eingebaut oder geändert wird und was beim Mergen nach `main` hinzukommt. Neue Branches oben ergänzen; nach dem Merge den Status nachziehen.

---

## `rattenkoenig-mantel`

**Status:** in Arbeit (noch nicht gemergt)
**Spielversion:** v0.8.7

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
