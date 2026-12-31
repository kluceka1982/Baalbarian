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
    variants: { glow: 'player-glow.png', marked: 'player-marked.png', markedGlow: 'player-marked-glow.png', bone: 'player-bone.png', boneGlow: 'player-bone-glow.png', gold: 'player-gold.png', goldGlow: 'player-gold-glow.png', abyss: 'player-abyss.png', abyssGlow: 'player-abyss-glow.png' },
  },
  axeman: {
    sheet: 'axeman.png', cell: [80, 72], foot: [34, 68], cols: 8,
    frames: ['idle0', 'idle1', 'jumpUp', 'fall', 'crouch', 'slashWind', 'slashHit', 'slashFollow', 'kickWind', 'kickHit', 'block', 'hurt', 'dieFall', 'dieLie', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'whirl0', 'whirl1', 'whirl2', 'whirl3', 'roll0', 'roll1', 'roll2', 'roll3'],
    variants: { glow: 'axeman-glow.png', marked: 'axeman-marked.png', markedGlow: 'axeman-marked-glow.png', bone: 'axeman-bone.png', boneGlow: 'axeman-bone-glow.png', gold: 'axeman-gold.png', goldGlow: 'axeman-gold-glow.png', abyss: 'axeman-abyss.png', abyssGlow: 'axeman-abyss-glow.png' },
  },
  hexer: {
    sheet: 'hexer.png', cell: [112, 96], foot: [50, 81], cols: 8,
    frames: ['idle0', 'idle1', 'jumpUp', 'fall', 'crouch', 'slashWind', 'slashHit', 'slashFollow', 'kickWind', 'kickHit', 'block', 'hurt', 'dieFall', 'dieLie', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'whirl0', 'whirl1', 'whirl2', 'whirl3', 'roll0', 'roll1', 'roll2', 'roll3'],
    variants: { glow: 'hexer-glow.png', marked: 'hexer-marked.png', markedGlow: 'hexer-marked-glow.png', bone: 'hexer-bone.png', boneGlow: 'hexer-bone-glow.png', gold: 'hexer-gold.png', goldGlow: 'hexer-gold-glow.png', abyss: 'hexer-abyss.png', abyssGlow: 'hexer-abyss-glow.png' },
  },
  clawer: {
    sheet: 'clawer.png', cell: [72, 72], foot: [33, 64], cols: 8,
    frames: ['idle0', 'idle1', 'jumpUp', 'fall', 'crouch', 'slashWind', 'slashHit', 'slashFollow', 'kickWind', 'kickHit', 'block', 'hurt', 'dieFall', 'dieLie', 'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'whirl0', 'whirl1', 'whirl2', 'whirl3', 'roll0', 'roll1', 'roll2', 'roll3'],
    variants: { glow: 'clawer-glow.png', marked: 'clawer-marked.png', markedGlow: 'clawer-marked-glow.png', bone: 'clawer-bone.png', boneGlow: 'clawer-bone-glow.png', gold: 'clawer-gold.png', goldGlow: 'clawer-gold-glow.png', abyss: 'clawer-abyss.png', abyssGlow: 'clawer-abyss-glow.png' },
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
    sheet: 'demon.png', cell: [96, 88], foot: [35, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'demon-elite.png', rage: 'demon-rage.png', eliteRage: 'demon-elite-rage.png' },
  },
  gravehound: {
    sheet: 'gravehound.png', cell: [56, 40], foot: [22, 37], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'gravehound-elite.png' },
  },
  phantom: {
    sheet: 'phantom.png', cell: [64, 56], foot: [31, 46], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'phantom-elite.png' },
  },
  shieldgrave: {
    sheet: 'shieldgrave.png', cell: [32, 40], foot: [10, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldgrave-elite.png' },
  },
  banshee: {
    sheet: 'banshee.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'banshee-elite.png' },
  },
  gravedigger: {
    sheet: 'gravedigger.png', cell: [96, 88], foot: [34, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'gravedigger-elite.png', rage: 'gravedigger-rage.png', eliteRage: 'gravedigger-elite-rage.png' },
  },
  plaguerat: {
    sheet: 'plaguerat.png', cell: [56, 40], foot: [25, 36], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'plaguerat-elite.png' },
  },
  warden: {
    sheet: 'warden.png', cell: [56, 56], foot: [28, 50], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'warden-elite.png' },
  },
  shieldplague: {
    sheet: 'shieldplague.png', cell: [40, 40], foot: [13, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldplague-elite.png' },
  },
  plaguedoc: {
    sheet: 'plaguedoc.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'plaguedoc-elite.png' },
  },
  colossus: {
    sheet: 'colossus.png', cell: [88, 88], foot: [30, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'colossus-elite.png', rage: 'colossus-rage.png', eliteRage: 'colossus-elite-rage.png' },
  },
  reefclaw: {
    sheet: 'reefclaw.png', cell: [56, 48], foot: [18, 38], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'reefclaw-elite.png' },
  },
  wrecker: {
    sheet: 'wrecker.png', cell: [56, 56], foot: [28, 52], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'wrecker-elite.png' },
  },
  shieldshore: {
    sheet: 'shieldshore.png', cell: [32, 32], foot: [12, 30], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldshore-elite.png' },
  },
  harpooner: {
    sheet: 'harpooner.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'harpooner-elite.png' },
  },
  barnacle: {
    sheet: 'barnacle.png', cell: [96, 96], foot: [34, 93], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'barnacle-elite.png', rage: 'barnacle-rage.png', eliteRage: 'barnacle-elite-rage.png' },
  },
  berserker: {
    sheet: 'berserker.png', cell: [56, 40], foot: [17, 37], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'berserker-elite.png' },
  },
  legionnaire: {
    sheet: 'legionnaire.png', cell: [56, 48], foot: [28, 43], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'legionnaire-elite.png' },
  },
  shieldfield: {
    sheet: 'shieldfield.png', cell: [40, 40], foot: [13, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldfield-elite.png' },
  },
  wardrummer: {
    sheet: 'wardrummer.png', cell: [88, 88], foot: [32, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'wardrummer-elite.png', rage: 'wardrummer-rage.png', eliteRage: 'wardrummer-elite-rage.png' },
  },
  siegearcher: {
    sheet: 'siegearcher.png', cell: [48, 48], foot: [17, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'siegearcher-elite.png' },
  },
  harpy: {
    sheet: 'harpy.png', cell: [64, 56], foot: [30, 52], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'harpy-elite.png' },
  },
  icewight: {
    sheet: 'icewight.png', cell: [48, 40], foot: [14, 34], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'icewight-elite.png' },
  },
  frostwarden: {
    sheet: 'frostwarden.png', cell: [48, 48], foot: [24, 45], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'frostwarden-elite.png' },
  },
  shieldpass: {
    sheet: 'shieldpass.png', cell: [32, 40], foot: [11, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldpass-elite.png' },
  },
  rimeshaman: {
    sheet: 'rimeshaman.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'rimeshaman-elite.png' },
  },
  frostogre: {
    sheet: 'frostogre.png', cell: [88, 88], foot: [30, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'frostogre-elite.png', rage: 'frostogre-rage.png', eliteRage: 'frostogre-elite-rage.png' },
  },
  dunestalker: {
    sheet: 'dunestalker.png', cell: [56, 48], foot: [20, 38], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'dunestalker-elite.png' },
  },
  sunlegion: {
    sheet: 'sunlegion.png', cell: [56, 56], foot: [28, 52], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'sunlegion-elite.png' },
  },
  shielddesert: {
    sheet: 'shielddesert.png', cell: [32, 40], foot: [11, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shielddesert-elite.png' },
  },
  dustcaller: {
    sheet: 'dustcaller.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'dustcaller-elite.png' },
  },
  bonecolossus: {
    sheet: 'bonecolossus.png', cell: [88, 88], foot: [29, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'bonecolossus-elite.png', rage: 'bonecolossus-rage.png', eliteRage: 'bonecolossus-elite-rage.png' },
  },
  drakeling: {
    sheet: 'drakeling.png', cell: [64, 48], foot: [31, 43], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'drakeling-elite.png' },
  },
  scaleguard: {
    sheet: 'scaleguard.png', cell: [48, 48], foot: [24, 45], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'scaleguard-elite.png' },
  },
  shieldlair: {
    sheet: 'shieldlair.png', cell: [32, 40], foot: [11, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldlair-elite.png' },
  },
  wyrmspeaker: {
    sheet: 'wyrmspeaker.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'wyrmspeaker-elite.png' },
  },
  hoardgolem: {
    sheet: 'hoardgolem.png', cell: [88, 88], foot: [29, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'hoardgolem-elite.png', rage: 'hoardgolem-rage.png', eliteRage: 'hoardgolem-elite-rage.png' },
  },
  voidstalker: {
    sheet: 'voidstalker.png', cell: [64, 40], foot: [32, 37], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'voidstalker-elite.png' },
  },
  runesentinel: {
    sheet: 'runesentinel.png', cell: [48, 56], foot: [24, 53], cols: 8,
    frames: ['windup', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'runesentinel-elite.png' },
  },
  shieldspire: {
    sheet: 'shieldspire.png', cell: [32, 40], foot: [11, 38], cols: 3,
    frames: ['up', 'aside', 'broken'],
    variants: { elite: 'shieldspire-elite.png' },
  },
  starseer: {
    sheet: 'starseer.png', cell: [32, 48], foot: [13, 45], cols: 8,
    frames: ['draw0', 'draw1', 'draw2', 'shoot', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'starseer-elite.png' },
  },
  voidcolossus: {
    sheet: 'voidcolossus.png', cell: [88, 88], foot: [29, 85], cols: 8,
    frames: ['windup0', 'windup1', 'attack', 'recover', 'stagger', 'walk0', 'walk1', 'walk2', 'walk3'],
    variants: { elite: 'voidcolossus-elite.png', rage: 'voidcolossus-rage.png', eliteRage: 'voidcolossus-elite-rage.png' },
  },
  idol: {
    sheet: 'idol.png', cell: [216, 240], foot: [96, 237], cols: 6,
    frames: ['body0', 'body1', 'cracked0', 'cracked1', 'slump0', 'slump1'],
    variants: {  },
  },
  idolarm: {
    sheet: 'idolarm.png', cell: [160, 232], foot: [59, 102], cols: 8,
    frames: ['rest', 'raise', 'throw', 'fistUp', 'fistSlam', 'sweepWind', 'sweep', 'sweepLow'],
    variants: {  },
  },
  queen: {
    sheet: 'queen.png', cell: [160, 176], foot: [84, 66], cols: 8,
    frames: ['hang0', 'hang1', 'hang2', 'spit', 'stabWind', 'stab', 'walk0', 'walk1', 'walk2', 'walk3', 'crouch', 'spray', 'lay', 'leap', 'fall', 'stuck0', 'stuck1', 'dead'],
    variants: { wrath: 'queen-wrath.png' },
  },
  hydrahead: {
    sheet: 'hydrahead.png', cell: [128, 128], foot: [74, 63], cols: 8,
    frames: ['idle', 'idle1', 'blink', 'hiss', 'rear', 'strike', 'stuck', 'stuck1', 'dead', 'midle', 'midle1', 'mblink', 'mhiss', 'mrear', 'mstrike', 'mstuck', 'mstuck1', 'mdead', 'mgulp', 'mbreath', 'mbreath1'],
    variants: { wrath: 'hydrahead-wrath.png' },
  },
  hydraneck: {
    sheet: 'hydraneck.png', cell: [80, 88], foot: [42, 46], cols: 8,
    frames: ['g0a0', 'g0a1', 'g0a2', 'g0a3', 'g0a4', 'g0a5', 'g0a6', 'g0a7', 'g0a8', 'g0a9', 'g0a10', 'g0a11', 'g0a12', 'g0a13', 'g0a14', 'g0a15', 'g0a16', 'g1a0', 'g1a1', 'g1a2', 'g1a3', 'g1a4', 'g1a5', 'g1a6', 'g1a7', 'g1a8', 'g1a9', 'g1a10', 'g1a11', 'g1a12', 'g1a13', 'g1a14', 'g1a15', 'g1a16', 'g2a0', 'g2a1', 'g2a2', 'g2a3', 'g2a4', 'g2a5', 'g2a6', 'g2a7', 'g2a8', 'g2a9', 'g2a10', 'g2a11', 'g2a12', 'g2a13', 'g2a14', 'g2a15', 'g2a16', 'g3a0', 'g3a1', 'g3a2', 'g3a3', 'g3a4', 'g3a5', 'g3a6', 'g3a7', 'g3a8', 'g3a9', 'g3a10', 'g3a11', 'g3a12', 'g3a13', 'g3a14', 'g3a15', 'g3a16', 'g4a0', 'g4a1', 'g4a2', 'g4a3', 'g4a4', 'g4a5', 'g4a6', 'g4a7', 'g4a8', 'g4a9', 'g4a10', 'g4a11', 'g4a12', 'g4a13', 'g4a14', 'g4a15', 'g4a16', 'g5a0', 'g5a1', 'g5a2', 'g5a3', 'g5a4', 'g5a5', 'g5a6', 'g5a7', 'g5a8', 'g5a9', 'g5a10', 'g5a11', 'g5a12', 'g5a13', 'g5a14', 'g5a15', 'g5a16'],
    variants: { wrath: 'hydraneck-wrath.png' },
  },
  hydrastump: {
    sheet: 'hydrastump.png', cell: [48, 64], foot: [22, 61], cols: 4,
    frames: ['cut', 'bud0', 'bud1', 'bud2'],
    variants: { wrath: 'hydrastump-wrath.png' },
  },
  hydrabody: {
    sheet: 'hydrabody.png', cell: [352, 72], foot: [175, 69], cols: 2,
    frames: ['rest', 'rest1'],
    variants: { wrath: 'hydrabody-wrath.png' },
  },
  vharog: {
    sheet: 'vharog.png', cell: [128, 136], foot: [65, 133], cols: 8,
    frames: ['walk0', 'walk1', 'walk2', 'walk3', 'clawWind', 'claw', 'swipeWind', 'swipe', 'shriekWind', 'shriek', 'chargeWind', 'charge', 'stunned', 'stagger', 'dead'],
    variants: { wrath: 'vharog-wrath.png' },
  },
  azhul: {
    sheet: 'azhul.png', cell: [144, 144], foot: [57, 141], cols: 8,
    frames: ['walk0', 'walk1', 'walk2', 'walk3', 'comboWind', 'combo', 'thrustWind', 'leapWind', 'leap', 'scytheWind', 'scythe', 'recover', 'collapse', 'rise', 'dead'],
    variants: { wrath: 'azhul-wrath.png' },
  },
  azhulsoul: {
    sheet: 'azhulsoul.png', cell: [56, 40], foot: [29, 23], cols: 3,
    frames: ['fly0', 'fly1', 'down'],
    variants: { wrath: 'azhulsoul-wrath.png' },
  },
  ratking: {
    sheet: 'ratking.png', cell: [152, 128], foot: [71, 125], cols: 8,
    frames: ['walk0', 'walk1', 'walk2', 'walk3', 'biteWind', 'bite', 'carpetWind', 'rollWind', 'recover', 'dead', 'roll0', 'roll1', 'roll2', 'roll3', 'walk0M', 'walk1M', 'walk2M', 'walk3M', 'biteWindM', 'biteM', 'carpetWindM', 'rollWindM', 'recoverM', 'deadM', 'roll0M', 'roll1M', 'roll2M', 'roll3M', 'walk0S', 'walk1S', 'walk2S', 'walk3S', 'biteWindS', 'biteS', 'carpetWindS', 'rollWindS', 'recoverS', 'deadS', 'roll0S', 'roll1S', 'roll2S', 'roll3S'],
    variants: { wrath: 'ratking-wrath.png' },
  },
  ratkingrat: {
    sheet: 'ratkingrat.png', cell: [40, 24], foot: [27, 21], cols: 5,
    frames: ['crawl0', 'crawl1', 'grey0', 'grey1', 'air'],
    variants: { wrath: 'ratkingrat-wrath.png' },
  },
  draugmar: {
    sheet: 'draugmar.png', cell: [224, 192], foot: [103, 189], cols: 8,
    frames: ['walk0', 'walk1', 'walk2', 'walk3', 'lashLowWind', 'lashLow', 'lashHighWind', 'lashHigh', 'slamWind', 'slam', 'spitWind', 'cannonWind', 'anchorWind', 'anchorSwing', 'hooked0', 'hooked1', 'recover', 'stagger', 'dead'],
    variants: { wrath: 'draugmar-wrath.png' },
  },
  draugmaranchor: {
    sheet: 'draugmaranchor.png', cell: [56, 64], foot: [27, 60], cols: 4,
    frames: ['anchor', 'link', 'link2', 'ball'],
    variants: { hot: 'draugmaranchor-hot.png' },
  },
  hrimgar: {
    sheet: 'hrimgar.png', cell: [248, 216], foot: [114, 213], cols: 8,
    frames: ['walk0', 'walk1', 'walk2', 'walk3', 'clubWind', 'club', 'breathWind', 'breath', 'spearWind', 'leapWind', 'leap', 'recover', 'stagger', 'dead', 'nwalk0', 'nwalk1', 'nwalk2', 'nwalk3', 'nclubWind', 'nclub', 'nbreathWind', 'nbreath', 'nspearWind', 'nleapWind', 'nleap', 'nrecover', 'nstagger', 'ndead'],
    variants: { wrath: 'hrimgar-wrath.png' },
  },
  hrimgareis: {
    sheet: 'hrimgareis.png', cell: [40, 32], foot: [20, 28], cols: 4,
    frames: ['platte0', 'platte1', 'zacke0', 'zacke1'],
    variants: {},
  },
  dunemaw: {
    sheet: 'dunemaw.png', cell: [208, 152], foot: [120, 149], cols: 8,
    frames: ['shut', 'shut1', 'open0', 'open1', 'open2', 'open3', 'roar', 'roar1', 'arc', 'arc1', 'dead'],
    variants: { wrath: 'dunemaw-wrath.png' },
  },
  baalthrone: {
    sheet: 'baalthrone.png', cell: [184, 216], foot: [91, 213], cols: 2,
    frames: ['intact', 'broken'],
    variants: {},
  },
  baal: {
    sheet: 'baal.png', cell: [192, 192], foot: [94, 189], cols: 8,
    frames: ['sit', 'sitCast', 'walk0', 'walk1', 'walk2', 'walk3', 'comboWind', 'comboWind2', 'combo', 'combo2', 'stompWind', 'rowWind', 'recover', 'stagger'],
    variants: {},
  },
  baalcolossus: {
    sheet: 'baalcolossus.png', cell: [440, 240], foot: [219, 230], cols: 5,
    frames: ['torso', 'beat', 'roar', 'stun', 'stunbeat'],
    variants: {},
  },
  baalfist: {
    sheet: 'baalfist.png', cell: [360, 240], foot: [144, 143], cols: 8,
    frames: ['rest', 'rm80', 'rm60', 'rm40', 'rm20', 'r0', 'r20', 'r40', 'r60', 'r80', 'r100', 'r120', 'r140', 'r160', 'r180', 'r200', 'r220', 'sm80', 'sm60', 'sm40', 'sm20', 's0', 's20', 's40', 's60', 's80', 's100', 's120', 's140', 's160', 's180', 's200', 's220'],
    variants: {},
  },
  baalpauldron: {
    sheet: 'baalpauldron.png', cell: [96, 96], foot: [36, 58], cols: 1,
    frames: ['iron'],
    variants: {},
  },
  ignarethhead: {
    sheet: 'ignarethhead.png', cell: [192, 112], foot: [105, 66], cols: 8,
    frames: ['shut', 'shut1', 'blink', 'snarl', 'open', 'breath', 'breath1', 'rear', 'lob', 'bite', 'daze', 'daze1', 'dead'],
    variants: { wrath: 'ignarethhead-wrath.png' },
  },
  ignarethneck: {
    sheet: 'ignarethneck.png', cell: [88, 80], foot: [46, 46], cols: 8,
    frames: ['g0a0', 'g0a1', 'g0a2', 'g0a3', 'g0a4', 'g0a5', 'g0a6', 'g0a7', 'g0a8', 'g0a9', 'g0a10', 'g0a11', 'g0a12', 'g1a0', 'g1a1', 'g1a2', 'g1a3', 'g1a4', 'g1a5', 'g1a6', 'g1a7', 'g1a8', 'g1a9', 'g1a10', 'g1a11', 'g1a12', 'g2a0', 'g2a1', 'g2a2', 'g2a3', 'g2a4', 'g2a5', 'g2a6', 'g2a7', 'g2a8', 'g2a9', 'g2a10', 'g2a11', 'g2a12', 'g3a0', 'g3a1', 'g3a2', 'g3a3', 'g3a4', 'g3a5', 'g3a6', 'g3a7', 'g3a8', 'g3a9', 'g3a10', 'g3a11', 'g3a12', 'g4a0', 'g4a1', 'g4a2', 'g4a3', 'g4a4', 'g4a5', 'g4a6', 'g4a7', 'g4a8', 'g4a9', 'g4a10', 'g4a11', 'g4a12'],
    variants: { wrath: 'ignarethneck-wrath.png' },
  },
  ignarethpaw: {
    sheet: 'ignarethpaw.png', cell: [208, 144], foot: [144, 141], cols: 8,
    frames: ['rest', 'rest1', 'up1', 'up2', 'up3', 'up4', 'up5', 'up6', 'up7', 'up8', 'slam'],
    variants: { wrath: 'ignarethpaw-wrath.png' },
  },
  ignarethden: {
    sheet: 'ignarethden.png', cell: [168, 248], foot: [100, 245], cols: 2,
    frames: ['back', 'front'],
    variants: {  },
  },
  malakar: {
    sheet: 'malakar.png', cell: [160, 200], foot: [76, 184], cols: 8,
    frames: ['float0', 'float1', 'float2', 'float3', 'cast', 'rally', 'star', 'dazed', 'dead'],
    variants: { wrath: 'malakar-wrath.png' },
  },
  malakarorb: {
    sheet: 'malakarorb.png', cell: [32, 32], foot: [15, 30], cols: 3,
    frames: ['white', 'flash', 'violet'],
    variants: {  },
  },
  merchant: {
    sheet: 'merchant.png', cell: [72, 72], foot: [32, 69], cols: 8,
    frames: ['idle0', 'idle1', 'idle2', 'idle3', 'blink', 'count0', 'count1', 'offer0', 'offer1'],
    variants: { ashen: 'merchant-ashen.png', dream: 'merchant-dream.png' },
  },
  merchantcart: {
    sheet: 'merchantcart.png', cell: [72, 80], foot: [69, 77], cols: 1,
    frames: ['rest'],
    variants: { ashen: 'merchantcart-ashen.png', dream: 'merchantcart-dream.png' },
  },
  merchantlamp: {
    sheet: 'merchantlamp.png', cell: [24, 32], foot: [11, 7], cols: 2,
    frames: ['lit0', 'lit1'],
    variants: { ashen: 'merchantlamp-ashen.png', dream: 'merchantlamp-dream.png' },
  },
  merchantstall: {
    sheet: 'merchantstall.png', cell: [144, 160], foot: [72, 158], cols: 2,
    frames: ['back', 'front'],
    variants: { ashen: 'merchantstall-ashen.png', dream: 'merchantstall-dream.png' },
  },
  merchantbust: {
    sheet: 'merchantbust.png', cell: [128, 136], foot: [60, 134], cols: 6,
    frames: ['idle0', 'idle1', 'idle2', 'blink', 'glad', 'stern'],
    variants: { ashen: 'merchantbust-ashen.png', dream: 'merchantbust-dream.png' },
  },
  merchantglim: {
    sheet: 'merchantglim.png', cell: [40, 56], foot: [19, 7], cols: 2,
    frames: ['lit0', 'lit1'],
    variants: { ashen: 'merchantglim-ashen.png', dream: 'merchantglim-dream.png' },
  },
};
