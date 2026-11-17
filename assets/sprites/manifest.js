'use strict';

/* =========================================================
   Sprite-Manifest – beschreibt die Bögen in diesem Ordner.
   Erzeugt von tools/sprite-export.html; von Hand anpassbar.

   Jeder Bogen ist ein Raster aus gleich großen Zellen (cell = [Breite, Höhe]),
   zeilenweise in der Reihenfolge von frames, cols Zellen pro Zeile.
   foot = Fußpunkt in jeder Zelle (Boden, Mitte zwischen den Füßen).
   1 Bildpixel = 1 Weltpixel. Alle Figuren schauen nach rechts.
   variants: optionale Farbvarianten mit demselben Raster; fehlt eine
   Datei, nimmt das Spiel den normalen Bogen.
   ========================================================= */

const SPRITE_MANIFEST = {
  player: {
    sheet: 'player.png', cell: [80, 72], foot: [34, 67], cols: 8,
    frames: ['idle0', 'idle1', 'jumpUp', 'fall', 'crouch', 'slashWind', 'slashHit', 'slashFollow', 'kickWind', 'kickHit', 'block', 'hurt', 'dieFall', 'dieLie', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'whirl0', 'whirl1', 'whirl2', 'whirl3', 'roll0', 'roll1', 'roll2', 'roll3'],
    variants: { glow: 'player-glow.png' },
  },
  ghoul: {
    sheet: 'ghoul.png', cell: [48, 40], foot: [16, 37], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'ghoul-elite.png' },
  },
  cultist: {
    sheet: 'cultist.png', cell: [48, 48], foot: [26, 45], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'cultist-elite.png' },
  },
  archer: {
    sheet: 'archer.png', cell: [48, 48], foot: [17, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'archer-elite.png' },
  },
  brute: {
    sheet: 'brute.png', cell: [88, 88], foot: [30, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'brute-elite.png', rage: 'brute-rage.png', eliteRage: 'brute-elite-rage.png' },
  },
  shield: {
    sheet: 'shield.png', cell: [32, 40], foot: [8, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shield-elite.png' },
  },
};
