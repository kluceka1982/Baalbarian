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
  axeman: {
    sheet: 'axeman.png', cell: [80, 72], foot: [34, 68], cols: 8,
    frames: ['idle0', 'idle1', 'jumpUp', 'fall', 'crouch', 'slashWind', 'slashHit', 'slashFollow', 'kickWind', 'kickHit', 'block', 'hurt', 'dieFall', 'dieLie', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'whirl0', 'whirl1', 'whirl2', 'whirl3', 'roll0', 'roll1', 'roll2', 'roll3'],
    variants: { glow: 'axeman-glow.png' },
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
  spider: {
    sheet: 'spider.png', cell: [48, 32], foot: [22, 29], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'spider-elite.png' },
  },
  werewolf: {
    sheet: 'werewolf.png', cell: [56, 40], foot: [22, 38], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'werewolf-elite.png' },
  },
  huntsman: {
    sheet: 'huntsman.png', cell: [48, 56], foot: [24, 53], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'huntsman-elite.png' },
  },
  shieldbark: {
    sheet: 'shieldbark.png', cell: [32, 40], foot: [9, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldbark-elite.png' },
  },
  treant: {
    sheet: 'treant.png', cell: [88, 88], foot: [29, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'treant-elite.png', rage: 'treant-rage.png', eliteRage: 'treant-elite-rage.png' },
  },
  drowned: {
    sheet: 'drowned.png', cell: [48, 40], foot: [16, 37], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'drowned-elite.png' },
  },
  lizard: {
    sheet: 'lizard.png', cell: [48, 56], foot: [26, 52], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'lizard-elite.png' },
  },
  shieldshell: {
    sheet: 'shieldshell.png', cell: [32, 40], foot: [11, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldshell-elite.png' },
  },
  hag: {
    sheet: 'hag.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'hag-elite.png' },
  },
  troll: {
    sheet: 'troll.png', cell: [88, 88], foot: [30, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'troll-elite.png', rage: 'troll-rage.png', eliteRage: 'troll-elite-rage.png' },
  },
  goblin: {
    sheet: 'goblin.png', cell: [56, 48], foot: [17, 42], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'goblin-elite.png' },
  },
  orcguard: {
    sheet: 'orcguard.png', cell: [48, 56], foot: [24, 53], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'orcguard-elite.png' },
  },
  shieldorc: {
    sheet: 'shieldorc.png', cell: [40, 40], foot: [14, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldorc-elite.png' },
  },
  thrower: {
    sheet: 'thrower.png', cell: [48, 40], foot: [16, 36], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'thrower-elite.png' },
  },
  warlord: {
    sheet: 'warlord.png', cell: [88, 88], foot: [30, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'warlord-elite.png', rage: 'warlord-rage.png', eliteRage: 'warlord-elite-rage.png' },
  },
  imp: {
    sheet: 'imp.png', cell: [56, 40], foot: [22, 36], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'imp-elite.png' },
  },
  hellknight: {
    sheet: 'hellknight.png', cell: [64, 56], foot: [32, 48], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'hellknight-elite.png' },
  },
  shieldhell: {
    sheet: 'shieldhell.png', cell: [32, 40], foot: [8, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldhell-elite.png' },
  },
  pyromancer: {
    sheet: 'pyromancer.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'pyromancer-elite.png' },
  },
  demon: {
    sheet: 'demon.png', cell: [96, 88], foot: [36, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'demon-elite.png', rage: 'demon-rage.png', eliteRage: 'demon-elite-rage.png' },
  },
};
