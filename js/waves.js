'use strict';

/* =========================================================
   Wellen: Zusammensetzung, Freischaltung neuer Gegner, Hinweise
   ========================================================= */

function waveWeights(n) {
  if (n <= 1) return { ghoul: 1 };
  if (n <= 3) return { ghoul: 0.65, cultist: 0.35 };
  if (n <= 5) return { ghoul: 0.45, cultist: 0.3, archer: 0.25 };
  return { ghoul: 0.35, cultist: 0.25, archer: 0.2, brute: 0.2 };
}

function pickWeighted(w) {
  let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) { r -= w[k]; if (r <= 0) return k; }
  return Object.keys(w)[0];
}

function buildWave(n) {
  const count = Math.min(20, 3 + 2 * n);
  const weights = waveWeights(n);
  const caps = { brute: 1 + Math.floor(Math.max(0, n - 6) / 3), archer: 2 + Math.floor(n / 6) };
  const counts = { ghoul: 0, cultist: 0, archer: 0, brute: 0 };
  const list = [];

  // ein neu freigeschalteter Typ taucht garantiert auf
  if (n === 2) list.push('cultist');
  if (n === 4) list.push('archer');
  if (n === 6) list.push('brute');
  list.forEach((t) => counts[t]++);

  while (list.length < count) {
    let t = pickWeighted(weights);
    if (caps[t] !== undefined && counts[t] >= caps[t]) t = 'ghoul';
    counts[t]++;
    list.push(t);
  }

  // mischen, aber mit zwei leichten Gegnern beginnen
  for (let i = list.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [list[i], list[j]] = [list[j], list[i]];
  }
  const easy = [];
  for (let i = 0; i < list.length && easy.length < 2;) {
    if (list[i] === 'ghoul') easy.push(list.splice(i, 1)[0]);
    else i++;
  }
  const queue = easy.concat(list).map((type) => ({ type, elite: false }));

  // Elite-Welle: ein Champion der Brut zum Schluss
  if (n % 5 === 0) queue.push({ type: 'brute', elite: true });
  return queue;
}

function spawnInterval(n) {
  return Math.max(0.6, 1.4 - n * 0.06);
}

function waveHint(n) {
  if (n === 1) return 'Ghule wittern Blut – J: Hieb · K: Tritt · L: Blocken';
  if (n === 2) return 'Schildkultisten – ein Tritt (K) bricht ihre Deckung';
  if (n === 4) return 'Skelettschützen – ducke dich (S) oder blocke (L)';
  if (n === 5) return 'Elite-Welle – ein Champion der Brut erscheint';
  if (n === 6) return 'Die Brut erwacht – blocke ihren schweren Hieb';
  if (n === 9) return 'Rot leuchtende Hiebe sind unblockbar – weiche aus!';
  if (n % 5 === 0) return 'Elite-Welle – ein Champion erscheint';
  const lines = [
    'Die Nacht wird dunkler …',
    'Sie kommen in größerer Zahl',
    'Halte stand, Barbar',
    'Blut für den roten Mond',
    'Kein Rückzug. Keine Gnade.',
  ];
  return lines[n % lines.length];
}
