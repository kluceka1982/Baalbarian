# Baalbarian

**Deutsch** · [English](#english)

Aktuelle Version: **v0.6**

Ein 2D-Arena-Brawler im Browser (HTML5 Canvas, reines JavaScript). Spielbar auf Deutsch und Englisch.

Die Optik ist an 16-Bit-Konsolenspiele angelehnt: Die Welt wird in 480×270 Pixeln gezeichnet und pixelscharf hochskaliert, mit Farbstufen und Dithering statt weicher Verläufe, handgepixelten Sprites für den Barbaren und alle Monster (eigene Farbpaletten, Champions in Blutrot und Gold), einer eingebauten Pixelschrift (inkl. Umlaute), Mosaik-Übergängen und einem abschaltbaren Röhrenbild.

## Starten

`index.html` im Browser öffnen – läuft auch per Doppelklick (`file://`), keine Installation und kein Build-Schritt nötig.

## Steuerung

| Aktion          | Taste              |
|-----------------|--------------------|
| Bewegen         | WASD / Pfeiltasten |
| Schlag          | J                  |
| Tritt           | K                  |
| Blocken         | L                  |
| Spezialangriff  | Leertaste          |
| Start           | Enter              |
| Pause           | P / Esc            |
| Ton an/aus      | M                  |
| Hilfe           | H                  |
| Sprache DE/EN   | T                  |
| Röhrenbild an/aus | C                |
| Ruhmeshalle     | R (Titel, Game Over) |
| Bestenliste exportieren / importieren | E / I (in der Ruhmeshalle) |

Die Sprache richtet sich beim ersten Start nach der Browsersprache; die Wahl per **T** wird gespeichert. Auch das Röhrenbild (**C**, Scanlines) merkt sich das Spiel.

## Ruhmeshalle (Bestenliste)

Wer es unter die besten 10 schafft, trägt am Ende seinen Namen ein (bis 12 Zeichen, **Enter** bestätigt, **Esc** verzichtet). Die Liste wird im Browser gespeichert (`localStorage`). In der Ruhmeshalle exportiert **E** sie als `.json`-Datei, **I** importiert eine solche Datei und führt sie mit der vorhandenen Liste zusammen – etwa um die Bestenliste auf einen anderen Rechner mitzunehmen.

## Sprites austauschen

Alle Figuren liegen als PNG-Bögen in `assets/sprites/` und lassen sich mit jedem Grafikprogramm (Aseprite, GIMP, Photoshop …) bearbeiten oder ersetzen – einfach die Datei überschreiben und das Spiel neu laden.

- **Ein Bogen pro Figur** (`player.png`, `ghoul.png`, `cultist.png`, `shield.png`, `archer.png`, `brute.png`): alle Animationsbilder in einem Raster aus gleich großen Zellen, zeilenweise von links nach rechts.
- **1 Bildpixel = 1 Spielpixel.** Alle Figuren schauen nach **rechts**; nach links spiegelt das Spiel selbst.
- **Fußpunkt:** In jeder Zelle steht die Figur an derselben Stelle auf dem Boden. Zellgröße (`cell`), Fußpunkt (`foot`), Bilder pro Zeile (`cols`) und die Reihenfolge der Bilder (`frames`) stehen in `assets/sprites/manifest.js`.
- **Vorlagen:** `assets/sprites/guides/*-guide.png` zeigen jeden Bogen vergrößert mit Bildnamen, Bodenlinie und rot markiertem Fußpunkt.
- **Farbvarianten** sind eigene Bögen im selben Raster: `player-glow.png` (glühende Klinge bei voller Energie), `*-elite.png` (Champions), `brute-rage.png` und `brute-elite-rage.png` (unblockbarer Hieb der Brut). Sie sind optional – fehlt eine, nimmt das Spiel den normalen Bogen.
- **Neu erzeugen:** `tools/sprite-export.html` im Browser öffnen; die Seite erzeugt alle Bögen, Vorlagen und `manifest.js` aus dem Generator (`tools/sprite-generator.js`) und bietet sie zum Herunterladen an. Achtung: Das überschreibt eigene Änderungen – vorher sichern.

---

## English

Current version: **v0.6**

A 2D arena brawler for the browser (HTML5 Canvas, plain JavaScript). Playable in German and English.

The look is inspired by 16-bit console games: the world is drawn at 480×270 pixels and scaled up crisply, with colour bands and dithering instead of smooth gradients, hand-pixelled sprites for the barbarian and every monster (each with its own palette, champions in blood red and gold), a built-in pixel font (umlauts included), mosaic transitions and an optional CRT filter.

### Getting started

Open `index.html` in your browser – it also works with a double-click (`file://`); no installation or build step required.

### Controls

| Action          | Key                |
|-----------------|--------------------|
| Move            | WASD / arrow keys  |
| Slash           | J                  |
| Kick            | K                  |
| Block           | L                  |
| Special attack  | Space              |
| Start           | Enter              |
| Pause           | P / Esc            |
| Sound on/off    | M                  |
| Help            | H                  |
| Language DE/EN  | T                  |
| CRT filter on/off | C                |
| Hall of Legends | R (title, game over) |
| Export / import high scores | E / I (in the Hall of Legends) |

On first launch the language follows your browser setting; your choice via **T** is saved. The CRT filter setting (**C**, scanlines) is remembered as well.

### Hall of Legends (high scores)

Make the top 10 and you carve your name into the list at the end of a run (up to 12 characters, **Enter** confirms, **Esc** skips). The list is stored in your browser (`localStorage`). In the Hall of Legends, **E** exports it as a `.json` file and **I** imports such a file, merging it with your current list – handy for taking your high scores to another computer.

### Replacing sprites

Every character lives as a PNG sheet in `assets/sprites/` and can be edited or replaced with any image editor (Aseprite, GIMP, Photoshop …) – just overwrite the file and reload the game.

- **One sheet per character** (`player.png`, `ghoul.png`, `cultist.png`, `shield.png`, `archer.png`, `brute.png`): all animation frames in a grid of equally sized cells, row by row from left to right.
- **1 image pixel = 1 game pixel.** All characters face **right**; the game mirrors them for facing left.
- **Foot point:** in every cell the character stands on the ground at the same spot. Cell size (`cell`), foot point (`foot`), frames per row (`cols`) and frame order (`frames`) are listed in `assets/sprites/manifest.js`.
- **Guides:** `assets/sprites/guides/*-guide.png` show each sheet enlarged with frame names, ground line and the foot point marked in red.
- **Colour variants** are separate sheets on the same grid: `player-glow.png` (glowing blade at full energy), `*-elite.png` (champions), `brute-rage.png` and `brute-elite-rage.png` (the Brood's unblockable blow). They are optional – if one is missing, the game uses the regular sheet.
- **Regenerating:** open `tools/sprite-export.html` in your browser; it builds all sheets, guides and `manifest.js` from the generator (`tools/sprite-generator.js`) and offers them as downloads. Note: this overwrites your own edits – make a backup first.
