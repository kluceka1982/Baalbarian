'use strict';

/* =========================================================
   Abspann und wahres Ende
   Nach Baal: Epilog als Storybild (STORY, js/game.js), dann der
   Abspann mit Parade der besiegten Bosse und Statistik des Laufs.
   Nach Baal in New Game+ 2 wählt der Barbar zuerst sein Schicksal
   (ENDING): den Thron besteigen oder zerschlagen – jedes mit
   eigenem Storybild, Epilog, eigener Farbe und eigener Musik.
   Danach Siegesbild (VICTORY) mit Namenseingabe und Ruhmeshalle.

   g.credits = { t, kind: 'normal' | 'throne' | 'shatter', len }
   len (Höhe der Rolle) trägt js/render.js beim Zeichnen ein.
   Texte: credits.*, ending.*, victory.* in js/i18n.js
   ========================================================= */

const CREDITS = {
  speed: 38,        // Einheiten je Sekunde
  fast: 6,          // gehaltene Taste: so viel schneller
  skipAfter: 2,     // ESC überspringt frühestens nach so vielen Sekunden
};

function startCredits(kind) {
  const p = g.player;
  g.clears = Math.min(NG_MAX + 1, g.clears + 1);
  Stats.cleared();
  gainXp('victory', MASTERY.xp.victory);   // Meisterschaft: Baal gestürzt – gleich abrechnen (New Game+ zählt weiter)
  masteryCredit();
  Checkpoint.clear(g.runId);   // Lauf vollendet: sein Runenstein verfällt (New Game+ setzt einen neuen)
  g.enemies = []; g.arrows = []; g.hazards = []; g.coins = [];
  g.boss = null; g.stage = 'cleared';
  Arena.reset();
  p.dot = null; p.blight = null; p.frost = null; p.blindT = 0; p.slowT = 0; p.chill = null; p.attack = null; p.whirl = null; p.dodge = null; p.smash = null; p.blocking = false;
  p.x = ARENA_W / 2; p.vx = 0; p.kbVx = 0; p.y = GROUND_Y; p.vy = 0; p.facing = 1;
  g.cam.x = clamp(p.x - VIEW_W / 2, 0, ARENA_W - VIEW_W);
  g.banners = [];
  if (kind === 'ending') { setState('ENDING'); return; }
  openStory('normal');
}

// wahres Ende: die Wahl bestimmt Epilog und Schlussbild; das Abzeichen im Titel bleibt
function chooseEnding(choice) {
  Sfx.boon();
  g.ending = choice;
  Stats.add(choice);   // Thron bestiegen / zerschlagen
  if (!g.practice) {
    g.trueEnd = choice;
    Store.set('baalbarian.trueEnd', choice);
  }
  openStory(choice);
}

function updateCredits(dt) {
  const c = g.credits;
  if (!c) return;
  const hold = Input.down.has('Enter') || Input.down.has('Space') || Controls.down('slash') || Input.isDown(['Mouse0', 'PadA']);
  c.t += dt * (hold && g.stateT > 0.5 ? CREDITS.fast : 1);
  const skip = g.stateT > CREDITS.skipAfter && Input.wasPressed(KEYS.back);
  if (skip || c.t * CREDITS.speed > c.len + VIEW_H) finishCredits();
}

function finishCredits() {
  Sfx.select();
  Stats.runEnded('victory');
  recordRun();
  g.victoryScores = false;
  setState('VICTORY');
}

// Spielzeit als m:ss bzw. h:mm:ss
function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
}
