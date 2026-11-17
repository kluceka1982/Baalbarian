# Baalbarian

**Deutsch** · [English](#english)

Aktuelle Version: **v0.8**

Ein 2D-Arena-Brawler im Browser (HTML5 Canvas, reines JavaScript). Spielbar auf Deutsch und Englisch.

Die Optik ist an 16-Bit-Konsolenspiele angelehnt: Die Welt wird in 480×270 Pixeln gezeichnet und pixelscharf hochskaliert, mit Farbstufen und Dithering statt weicher Verläufe, handgepixelten Sprites für den Barbaren und alle Monster (eigene Farbpaletten, Champions in Blutrot und Gold), einer eingebauten Pixelschrift (inkl. Umlaute), Mosaik-Übergängen und einem abschaltbaren Röhrenbild.

## Starten

`index.html` im Browser öffnen – läuft auch per Doppelklick (`file://`), keine Installation und kein Build-Schritt nötig.

## Steuerung

Es gibt zwei Steuerungsmodi mit je eigener Belegung: **Nur Tastatur** und **Tastatur + Maus**. Modus und Tasten stellst du im Menü **Tastenbelegung** ein (**B** auf dem Titelbildschirm oder in der Pause). Standardbelegung:

| Aktion          | Nur Tastatur       | Tastatur + Maus             |
|-----------------|--------------------|-----------------------------|
| Bewegen         | WASD / Pfeiltasten | WASD                        |
| Schlag          | J                  | Linke Maustaste             |
| Tritt           | K                  | F / Maustaste 4 (Daumen)    |
| Blocken         | L                  | Rechte Maustaste (halten)   |
| Ausweichrolle   | Umschalt (Shift)   | Umschalt / Maustaste 5      |
| Spezialangriff  | Leertaste          | Leertaste / Mittlere Maustaste |

Feste Tasten (in beiden Modi):

| Aktion          | Taste              |
|-----------------|--------------------|
| Start           | Enter              |
| Tastenbelegung  | B (Titel, Pause)   |
| Pause           | P / Esc            |
| Ton an/aus      | M                  |
| Hilfe           | H                  |
| Sprache DE/EN   | T                  |
| Röhrenbild an/aus | C                |
| Ruhmeshalle     | R (Titel, Game Over) |
| Bestenliste exportieren / importieren | E / I (in der Ruhmeshalle) |

Die Sprache richtet sich beim ersten Start nach der Browsersprache; die Wahl per **T** wird gespeichert. Auch das Röhrenbild (**C**, Scanlines) merkt sich das Spiel.

Im Menü **Tastenbelegung** wählst du mit **↑/↓** eine Aktion und mit **←/→** den ersten oder zweiten Platz (in der obersten Zeile wechselst du so den Modus). **Enter** belegt den Platz neu – einfach die gewünschte Taste bzw. Maustaste drücken, **Esc** bricht ab. **Entf** leert einen Platz, **R** stellt die Standardbelegung des Modus wieder her. Ist eine Taste schon vergeben, wandert sie zur neuen Aktion. Enter und Esc bleiben den Menüs vorbehalten; das Mausrad taugt nur für Aktionen, die man nicht halten muss. Belegt man eine feste Taste wie M oder H, hat im Kampf die Aktion Vorrang. Alle Hinweise im Spiel zeigen die aktuelle Belegung; sie wird im Browser gespeichert.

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

## Versionsverlauf

Die Versionsnummer gibt es seit v0.5; die Stände davor sind nachträglich nummeriert.

### v0.8 – Steuerungsmodi und freie Tastenbelegung
- Zwei Steuerungsmodi: **Nur Tastatur** und **Tastatur + Maus** (Linksklick Hieb, Rechtsklick Block, Daumentasten für Tritt und Rolle).
- Neues Menü **Tastenbelegung** (**B**): jede Kampfaktion mit zwei frei wählbaren Tasten oder Maustasten, getrennt für beide Modi, gespeichert im Browser.
- Tastenleiste, Steuerungsübersicht, Wellenhinweise und Kampftexte zeigen stets die aktuelle Belegung.

### v0.7 – Ausweichrolle und Ausdauer
- Neue Ausweichrolle auf **Umschalt**: Hechtrolle in Laufrichtung, kurz unverwundbar, flach genug für Pfeile, rollt durch Gegner hindurch und entgeht auch den unblockbaren Hieben der Brut.
- Ausdauerleiste unter der Energie: Rolle und jeder geblockte Treffer kosten je ein Viertel, die volle Leiste reicht also für vier Aktionen. Sie füllt sich ständig von selbst wieder auf (leer bis voll in etwa 7 Sekunden). Ein perfekter Block kostet nichts.
- Bei leerer Leiste bricht die Deckung, und der Treffer geht voll durch.
- Vier neue Bilder für den Barbaren (Hechtsprung und Rolle) mit Nachbildern; eigener Rollen-Sound.

### v0.6 – Austauschbare Sprite-Bögen
- Alle Figuren liegen als PNG-Bögen in `assets/sprites/` und lassen sich mit jedem Grafikprogramm bearbeiten oder ersetzen.
- Festes Raster pro Figur (gleiche Zellgröße, gemeinsamer Fußpunkt), Aufbau in `assets/sprites/manifest.js`, Zeichenvorlagen in `assets/sprites/guides/`.
- Farbvarianten (glühende Klinge, Champions, Zorn der Brut) als eigene, optionale Bögen.
- Spiegeln, weißer Treffer-Blitz und Auflösen laufen ohne Pixel-Lesen – das Spiel startet weiterhin per `file://`.
- Generator und Export-Seite (`tools/`) erzeugen Bögen, Vorlagen und Manifest auf Wunsch neu.

### v0.5 – Handgepixelte Sprites und Versionsnummer
- Handgepixelte 16-Bit-Sprites ersetzen die alten Vektorfiguren.
- Barbar mit 24 Bildern (Stehen, Laufen, Sprung, Ducken, Hieb, Tritt, Block, Treffer, Tod, Wirbel); die Klinge glüht bei voller Energie.
- Ghul, Kultist (Schild als eigene Ebene), Skelettschütze und Brut mit je 7–9 Bildern, eigenen Farbpaletten und Champions in Blutrot und Gold; rote Zorn-Palette für die unblockbaren Hiebe der Brut.
- Ducken ist so tief, dass Pfeile sichtbar über die Hörner fliegen.
- Versionsnummer auf dem Titelbildschirm, im Pausemenü und im Highscore-Export.

### v0.4 – 16-Bit-Optik im SNES-Stil
- Die Welt wird in 480×270 Pixeln gezeichnet und ganzzahlig, pixelscharf hochskaliert.
- Kulisse mit Farbstufen und Dithering statt weicher Verläufe, 15-Bit-Farben.
- Eingebaute Pixelschrift inkl. Umlaute und Akzente (keine Webfonts mehr nötig).
- HUD und Menüs als Fenster mit Bronze-Rahmen, segmentierten Leisten und Farbzyklus.
- Mosaik-Übergang bei jedem Bildwechsel; Röhrenbild (Scanlines) mit **C** umschaltbar.

### v0.3 – Ruhmeshalle
- Bestenliste der besten 10 mit Namenseintrag am Spielende.
- Ruhmeshalle über **R** im Titel- und Game-Over-Bild.
- Export (**E**) als `.json`-Datei und Import (**I**) mit Zusammenführen der Listen.

### v0.2 – Deutsch und Englisch
- Alle Spieltexte auf Deutsch und Englisch, Umschalten mit **T** (gespeichert, erster Start nach Browsersprache).
- Zahlen im Format der gewählten Sprache.

### v0.1 – Erste spielbare Fassung
- Arena-Brawler über zwei Bildschirmbreiten mit endlosen, immer stärkeren Wellen.
- Kampf mit Hieb, Tritt und Block; perfekter Block kurz vor dem Treffer lädt Energie auf.
- Spezialangriff Wirbel bei voller Energie; Kombo-Multiplikator für Punkte.
- Vier Gegnertypen, die nach und nach erscheinen: Ghul, Schildkultist (Tritt bricht die Deckung), Skelettschütze (Pfeile auf Kopfhöhe – ducken oder blocken) und die gepanzerte Brut mit unblockbaren Hieben.
- Elite-Welle alle fünf Wellen mit einem Champion.
- Synthetisierter Ton, Pause- und Hilfebildschirm.

---

## English

Current version: **v0.8**

A 2D arena brawler for the browser (HTML5 Canvas, plain JavaScript). Playable in German and English.

The look is inspired by 16-bit console games: the world is drawn at 480×270 pixels and scaled up crisply, with colour bands and dithering instead of smooth gradients, hand-pixelled sprites for the barbarian and every monster (each with its own palette, champions in blood red and gold), a built-in pixel font (umlauts included), mosaic transitions and an optional CRT filter.

### Getting started

Open `index.html` in your browser – it also works with a double-click (`file://`); no installation or build step required.

### Controls

There are two control modes, each with its own bindings: **Keyboard only** and **Keyboard + Mouse**. Pick the mode and your keys in the **Key bindings** menu (**B** on the title screen or while paused). Default bindings:

| Action          | Keyboard only      | Keyboard + Mouse            |
|-----------------|--------------------|-----------------------------|
| Move            | WASD / arrow keys  | WASD                        |
| Slash           | J                  | Left mouse button           |
| Kick            | K                  | F / mouse button 4 (thumb)  |
| Block           | L                  | Right mouse button (hold)   |
| Dodge roll      | Shift              | Shift / mouse button 5      |
| Special attack  | Space              | Space / middle mouse button |

Fixed keys (in both modes):

| Action          | Key                |
|-----------------|--------------------|
| Start           | Enter              |
| Key bindings    | B (title, pause)   |
| Pause           | P / Esc            |
| Sound on/off    | M                  |
| Help            | H                  |
| Language DE/EN  | T                  |
| CRT filter on/off | C                |
| Hall of Legends | R (title, game over) |
| Export / import high scores | E / I (in the Hall of Legends) |

On first launch the language follows your browser setting; your choice via **T** is saved. The CRT filter setting (**C**, scanlines) is remembered as well.

In the **Key bindings** menu, **↑/↓** selects an action and **←/→** the first or second slot (on the top row this switches the mode). **Enter** rebinds the slot – just press the key or mouse button you want, **Esc** cancels. **Del** clears a slot, **R** restores the mode's defaults. A key that is already taken moves over to the new action. Enter and Esc are reserved for the menus, and the mouse wheel only works for actions you don't have to hold. If you bind a fixed key such as M or H, the action wins during battle. Every hint in the game shows your current bindings, and they are saved in your browser.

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

### Version history

Version numbers exist since v0.5; earlier builds were numbered retroactively.

#### v0.8 – Control modes and key remapping
- Two control modes: **Keyboard only** and **Keyboard + Mouse** (left click slashes, right click blocks, thumb buttons kick and roll).
- New **Key bindings** menu (**B**): every combat action takes two keys or mouse buttons of your choice, separately for each mode, saved in your browser.
- The key bar, controls overview, wave hints and combat texts always show your current bindings.

#### v0.7 – Dodge roll and stamina
- New dodge roll on **Shift**: a diving roll in the direction you are moving, briefly invulnerable, low enough for arrows, rolls straight through enemies and even escapes the Brood's unblockable blows.
- Stamina bar below the energy bar: a roll and every blocked hit each cost a quarter, so a full bar lasts four actions. It keeps refilling on its own (empty to full in about 7 seconds). A perfect block costs nothing.
- With an empty bar your guard breaks and the blow lands in full.
- Four new barbarian frames (dive and roll) with afterimages, plus a sound of its own for the roll.

#### v0.6 – Replaceable sprite sheets
- Every character lives as a PNG sheet in `assets/sprites/` and can be edited or replaced with any image editor.
- Fixed grid per character (same cell size, shared foot point), layout in `assets/sprites/manifest.js`, drawing guides in `assets/sprites/guides/`.
- Colour variants (glowing blade, champions, the Brood's rage) as separate, optional sheets.
- Mirroring, the white hit flash and the dissolve effect work without reading pixels – the game still runs via `file://`.
- Generator and export page (`tools/`) rebuild sheets, guides and manifest on demand.

#### v0.5 – Hand-pixelled sprites and version number
- Hand-pixelled 16-bit sprites replace the old vector figures.
- Barbarian with 24 frames (idle, run, jump, crouch, slash, kick, block, hit, death, whirlwind); the blade glows at full energy.
- Ghoul, cultist (shield on its own layer), skeleton archer and Brood with 7–9 frames each, their own palettes and champions in blood red and gold; a red rage palette marks the Brood's unblockable blows.
- Crouching is low enough for arrows to visibly pass over the horns.
- Version number on the title screen, in the pause menu and in the high-score export.

#### v0.4 – SNES-style 16-bit look
- The world is drawn at 480×270 pixels and scaled up by whole numbers, pixel-sharp.
- Backdrop with colour bands and dithering instead of smooth gradients, 15-bit colours.
- Built-in pixel font with umlauts and accents (no web fonts required).
- HUD and menus as windows with bronze frames, segmented bars and colour cycling.
- Mosaic transition on every screen change; CRT filter (scanlines) toggled with **C**.

#### v0.3 – Hall of Legends
- Top-10 high-score list with name entry at the end of a run.
- Hall of Legends via **R** on the title and game-over screens.
- Export (**E**) as a `.json` file and import (**I**) that merges both lists.

#### v0.2 – German and English
- All game text in German and English, switch with **T** (saved; first launch follows the browser language).
- Numbers formatted for the chosen language.

#### v0.1 – First playable build
- Arena brawler spanning two screen widths with endless, ever-stronger waves.
- Combat with slash, kick and block; a perfect block just before impact charges energy.
- Whirlwind special attack at full energy; combo multiplier for points.
- Four enemy types unlocked over time: ghoul, shield cultist (a kick breaks their guard), skeleton archer (arrows at head height – crouch or block) and the armoured Brood with unblockable blows.
- Elite wave every fifth wave with a champion.
- Synthesised sound, pause and help screens.
