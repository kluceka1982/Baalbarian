# Baalbarian

**Deutsch** · [English](#english)

Aktuelle Version: **v0.5**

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

---

## English

Current version: **v0.5**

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
