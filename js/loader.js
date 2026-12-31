'use strict';

/* =========================================================
   Ladebildschirm: In der Esse liegt eine Klinge, deren Glut vom
   Heft zur Spitze wandert – sie ist der Ladebalken. Hinter ihr
   öffnet Baals Schatten langsam die Augen. Ist alles bereit, bleibt
   das Bild stehen und bittet um eine Taste („Entfache die Glut“);
   sie gibt zugleich den Ton frei. Dann folgt das Studio-Intro.

   Ablauf:
   1. Skripte: Sie stehen in index.html als <script type="text/x-game">
      und laufen nicht von selbst. Der Lader hängt sie der Reihe nach
      als klassische Skripte ein (läuft auch per file://); über http
      werden alle vorab parallel angefordert.
      Das src-Attribut muss dort stehen bleiben: Der Updater
      (js/update.js), auch der schon ausgelieferter Versionen, sucht
      die Dateien mit script[src].
   2. Sprite-Bögen: warten, bis js/sprites.js alle zerlegt hat.
   3. Backen: Titelbild, Kulissen aller Reiche, Lichtscheine, Shader
      (Render.warmSteps), damit im Lauf nichts mehr nachgeladen wird.
   4. Warten auf Taste oder Klick, Aufflammen.
   Dann startet bootGame() aus js/game.js die Spielschleife.

   Der Lader läuft vor allen Spielskripten: Gezeichnet wird ab
   js/config.js, Schrift erscheint ab js/pixelfont.js und js/i18n.js
   (darum stehen die drei vorn). Fehlt er, startet js/game.js selbst.
   ========================================================= */

const Loader = (() => {
  const CFG = {
    share: { scripts: 0.4, sheets: 0.25, warm: 0.35 },   // Anteile am Balken
    minFill: 1.8,       // schneller füllt sich die Klinge nie (s), sonst blitzt das Bild nur auf
    budget: 10,         // Rechenzeit am Stück beim Backen (ms), dann darf der Browser zeichnen
    sheetWait: 30,      // so lange höchstens auf Sprite-Bögen warten (s)
    tries: 3,           // Versuche je Skript
    tipEvery: 6,        // Sekunden je Ratschlag
    flare: 0.8,         // Aufflammen nach dem Tastendruck (s)
  };
  // große Dateien zählen am Balken mehr
  const WEIGHT = { 'js/i18n.js': 5, 'js/render.js': 6, 'js/bosses.js': 3, 'js/backdrops.js': 3, 'js/bossart.js': 3, 'js/ulgroth.js': 1, 'js/game.js': 2, 'js/traits.js': 2 };
  const weight = (f) => WEIGHT[f] || 1;
  // einzige feste Texte: falls schon js/i18n.js nicht lädt
  const FAIL_RAW = ['Loading failed – click to retry', 'Laden fehlgeschlagen – Klick versucht es erneut'];

  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const files = [...document.querySelectorAll('script[type="text/x-game"]')].map((s) => s.getAttribute('src'));
  const part = { scripts: 0, sheets: 0, warm: 0 };       // je 0…1
  let boot = null, config = false, failed = false, over = false;
  let askT = -1;                                          // seit wann auf die Taste gewartet wird (Uhr t), -1 = lädt noch
  let t = 0, last = performance.now(), shown = 0, flareT = -1;

  const nextFrame = () => new Promise((ok) => requestAnimationFrame(ok));
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /* ---------- Laden ---------- */
  function inject(src) {
    return new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = () => { s.remove(); no(new Error(src + ' lädt nicht')); };
      document.body.appendChild(s);
    });
  }

  async function loadScripts() {
    if (location.protocol !== 'file:') {
      for (const f of files) {
        const l = document.createElement('link');
        l.rel = 'preload'; l.as = 'script'; l.href = f;
        document.head.appendChild(l);
      }
    }
    const all = files.reduce((n, f) => n + weight(f), 0);
    let done = 0;
    for (const f of files) {
      for (let n = 1; ; n++) {
        try { await inject(f); break; } catch (e) {
          if (n >= CFG.tries) throw e;
          await pause(800 * n);
        }
      }
      if (f === 'js/config.js') config = true;
      done += weight(f);
      part.scripts = done / all;
    }
    if (!boot) throw new Error('js/game.js ist nicht durchgelaufen');
  }

  async function loadSheets() {
    const until = performance.now() + CFG.sheetWait * 1000;
    while (!Sprites.ready && performance.now() < until) await pause(30);
    part.sheets = 1;
  }

  // Ein Schritt, der scheitert, hält den Start nicht auf: Das Spiel bäckt dann wie früher bei Bedarf
  async function warm() {
    const steps = [() => { Sfx.init(); }, ...Render.warmSteps(g)];
    for (let i = 0; i < steps.length;) {
      await pause(0);        // nicht an die Bildrate gebunden: der Browser zeichnet dazwischen, wann er kann
      const end = performance.now() + CFG.budget;
      do {
        let again = false;
        try { again = steps[i]() === true; } catch (e) { console.warn('[loader] Vorbereiten übersprungen:', e); }
        if (again) break;
        i++;
      } while (i < steps.length && performance.now() < end);
      part.warm = i / steps.length;
    }
  }

  // Wartet auf eine frische Taste oder einen Klick und liefert ihren Code. Mausrad, Alt und Win zählen nicht (Fensterwechsel).
  // Controller-Tasten geben den Ton im Browser nicht frei und zählen nur, wenn er schon läuft oder nicht gebraucht wird.
  async function askKey() {
    const soundless = () => Sfx.running() || Sfx.muted || !Sfx.available();
    let code = null;
    const onInput = (e) => {
      const c = e.type === 'mousedown' ? 'Mouse' + e.button : e.code;
      if (!e.repeat && c && !/^(Alt|Meta|OS)/.test(c)) code = code || c;
    };
    Pad.poll();           // was schon gehalten wird, gilt nicht als Druck
    Input.reset();
    askT = t;
    canvas.removeAttribute('aria-busy');
    for (const ev of ['keydown', 'mousedown']) window.addEventListener(ev, onInput);
    while (!code) {
      await nextFrame();
      Pad.poll();
      if (!code && soundless()) code = [...Input.pressed].find((c) => isPadCode(c) && !c.startsWith('PadLs')) || null;
    }
    for (const ev of ['keydown', 'mousedown']) window.removeEventListener(ev, onInput);
    // Input.onAnyKey (js/game.js) hat den Ton angestoßen; gibt der Browser ihn nicht frei (z. B. bei Esc), geht es stumm weiter
    const until = performance.now() + WAKE_WAIT * 1000;
    while (!soundless() && performance.now() < until) await nextFrame();
    return code;
  }

  async function run() {
    try {
      await loadScripts();
      await loadSheets();
      await warm();
    } catch (e) {
      console.error('[loader]', e);
      failed = true;
      for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => location.reload(), { once: true });
      return;
    }
    while (shown < 1) await nextFrame();
    const code = await askKey();
    flareT = 0;
    if (Sfx.running()) Sfx.ignite();
    while (flareT < CFG.flare) await nextFrame();
    over = true;
    boot(code);
  }

  /* ---------- Bild (Weltpixel 480×270) ---------- */
  const PW = 480, PH = 270, INK = '#06040a';
  const BLADE = { x0: 150, x1: 398, y: 138, h: 10, tip: 34 };        // Klinge: Heft bis Spitze, Mittellinie, halbe Höhe
  const EYES = [[229, 49], [251, 49]];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const STEEL = [
    ['#14141c', '#23242f', '#363846', '#4e5162', '#74788c', '#a0a4b6'],    // kalt
    ['#1e0a0c', '#3a0e0e', '#5a1410', '#7a1c12', '#9a2a16', '#ba3a1a'],    // dunkelrot
    ['#4a0e0a', '#7a1a0c', '#a82c10', '#d04214', '#f05c1c', '#ff7c2a'],    // rot
    ['#8a2a0c', '#c04812', '#ec6c1a', '#ff922a', '#ffb84a', '#ffd870'],    // gelb
    ['#e08a2a', '#ffae3a', '#ffcc5a', '#ffe48a', '#fff4c0', '#ffffff'],    // weiß glühend
  ];
  const FLAME = ['#ffd34a', '#ff8a32', '#ff5a1e', '#c83a14', '#7a1a0a'];   // unten → oben
  const LOGO_HOT = ['#fff8e0', '#f8e0a8', '#f0c878', '#d89a48', '#b06a28', '#d89040', '#f0c060'];
  const LOGO_COLD = ['#4a4652', '#423e4a', '#3a3642', '#322e3a', '#2a2632', '#322e3a', '#3a3642'];
  // Name der Klinge: ᛒᛅᛅᛚᛋ᛬ᛒᛅᚾᛁ, altnordisch „Baals bani“ = Baals Töter. Jüngeres Futhark (Langzweigrunen), die Schrift der
  // Wikingerzeit. Achtung: Bei ᛅ (a) steigt der Querstrich nach rechts, bei ᚾ (n) fällt er; ᛬ trennt die Wörter.
  const RUNE = {
    B: ['##.....', '####...', '##.##..', '##..##.', '##.##..', '####...', '##.##..', '##..##.', '##.##..', '####...', '##.....'],
    A: ['...##...', '...##...', '...##...', '...##..#', '...##.##', '...####.', '.####...', '##.##...', '#..##...', '...##...', '...##...'],
    L: ['##.....', '####...', '##.##..', '##..##.', '##...##', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....'],
    S: ['##.....', '##.....', '##.....', '##...##', '##.####', '####.##', '##...##', '.....##', '.....##', '.....##', '.....##'],
    N: ['...##...', '...##...', '...##...', '#..##...', '##.##...', '.####...', '...####.', '...##.##', '...##..#', '...##...', '...##...'],
    I: ['##', '##', '##', '##', '##', '##', '##', '##', '##', '##', '##'],
    ':': ['..', '..', '##', '##', '..', '..', '..', '##', '##', '..', '..'],
  };
  const RUNES = [...'BAALS:BANI'].map((ch, i) => ({ x: BLADE.x0 + 18 + i * 19 - (RUNE[ch][0].length >> 1), px: RUNE[ch] }));

  const mk = (w, h) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return { cv, c: cv.getContext('2d') };
  };
  const dot = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const step = (a, n = 5) => Math.ceil(clamp(a, 0, 1) * n) / n;      // Deckkraft in festen Stufen
  const noise = (i, k) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  let A = null;        // gebackene Teile
  const sparks = [];

  // Hintergrund: Glutschein und davor Baals gehörnter Schatten, wie er im Titelbild über dem Logo steht
  function bakeBack() {
    const M = mk(PW, PH), m = M.c, X = 240;
    m.fillStyle = '#fff';
    for (const s of [-1, 1]) {
      m.beginPath();
      m.moveTo(X + s * 20, 45);
      m.quadraticCurveTo(X + s * 75, 49, X + s * 98, 4);
      m.quadraticCurveTo(X + s * 88, 34, X + s * 24, 31);
      m.closePath(); m.fill();
    }
    m.beginPath(); m.ellipse(X, 49, 26, 25, 0, 0, Math.PI * 2); m.fill();
    for (const [dx, h] of [[-15, 7], [-8, 10], [0, 14], [8, 10], [15, 7]]) {      // Zackenkrone
      m.beginPath(); m.moveTo(X + dx - 3, 30); m.lineTo(X + dx, 26 - h); m.lineTo(X + dx + 3, 30); m.closePath(); m.fill();
    }
    m.beginPath();
    m.moveTo(X - 23, 62);
    m.quadraticCurveTo(X - 60, 68, X - 105, 91); m.quadraticCurveTo(X - 125, 106, X - 131, 156);
    m.lineTo(X + 131, 156);
    m.quadraticCurveTo(X + 125, 106, X + 105, 91); m.quadraticCurveTo(X + 60, 68, X + 23, 62);
    m.closePath(); m.fill();
    const mask = m.getImageData(0, 0, PW, PH).data, solid = (x, y) => y >= 0 && mask[(y * PW + x) * 4 + 3] > 127;

    const B = mk(PW, PH), img = B.c.createImageData(PW, PH), d = img.data;
    const GLOW = ['#040206', '#0a0408', '#14070b', '#210a0d', '#320e0f', '#48140f'].map(rgb), SHADE = rgb('#060308'), RIM = rgb('#5a1a18');
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const forge = 1 - Math.hypot((x - 262) / 250, (y - 150) / 105), sky = 0.72 * (1 - Math.hypot((x - 240) / 200, (y - 44) / 72));
      const v = clamp(Math.max(forge, sky), 0, 1) * (GLOW.length - 1);
      let col = GLOW[Math.min(GLOW.length - 1, Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0))];
      if (solid(x, y) && bayer(x, y) > (y - 78) / 50) {      // der Rumpf löst sich nach unten im Rauch auf
        const edge = y < 84 && (!solid(x, y - 1) || !solid(x - 1, y) || !solid(x + 1, y));
        col = edge ? RIM : SHADE;
      }
      d.set([col[0], col[1], col[2], 255], (y * PW + x) * 4);
    }
    B.c.putImageData(img, 0, 0);

    // Esse: gemauerter Trog, seine Oberkante fängt das Licht
    const c = B.c;
    dot(c, 88, 158, 324, 20, INK);
    for (let row = 0; row < 2; row++) for (let i = -1; i < 14; i++) {
      const x = 90 + i * 24 + (row ? 12 : 0), x0 = Math.max(90, x), x1 = Math.min(410, x + 23), y = 160 + row * 8;
      if (x1 - x0 < 2) continue;
      const k = noise(i, row + 3);
      dot(c, x0, y, x1 - x0, 7, k > 0.6 ? '#241a20' : k > 0.3 ? '#1e151b' : '#181016');
      dot(c, x0, y, x1 - x0, 1, row ? '#2e2028' : '#5a241c');
    }
    return B.cv;
  }

  // Klinge in jeder Hitzestufe: Hohlkehle in der Mitte, oben Licht, Scharten in der Schneide
  function bakeBlade(cols, hot) {
    const { x0, x1, h, tip } = BLADE, H = h * 2 + 3, B = mk(x1 - x0 + 2, H), c = B.c;
    const half = (x) => (x > x1 - tip ? Math.round(h * Math.pow((x1 - x) / tip, 0.8)) : h) - (noise(Math.floor(x / 3), 7) > 0.93 ? 1 : 0);
    for (let x = x0; x <= x1; x++) {
      const q = half(x), X = x - x0;
      dot(c, X, h + 1 - q - 1, 1, q * 2 + 3, INK);
      for (let y = -q; y <= q; y++) {
        const groove = Math.abs(y) <= 6 && x < x1 - tip - 6;
        let s = y === -q ? 5 : y === q ? 1 : groove ? (y === -6 ? 0 : y === 6 ? 4 : 1) : y < 0 ? 4 : 2;
        if (!groove && s > 1 && s < 5 && noise(x, y) > 0.82) s--;      // Hammerspuren
        dot(c, X, h + 1 + y, 1, 1, cols[s]);
      }
    }
    if (hot < 0) for (const r of RUNES) rune(c, r, -x0, h + 1, '#0c0c12');     // kalt: nur eingeritzt
    return B.cv;
  }
  function rune(c, r, ox, y, col) {
    r.px.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') dot(c, r.x + ox + i, y - 5 + j, 1, 1, col); });
  }

  // Heft: Knauf mit Dorn, umwickelter Griff, gehörnte Parierstange mit Schädel
  function bakeHilt() {
    const B = mk(70, 60), c = B.c, Y = 30;       // Ursprung: Klingenansatz bei x = 60
    const iron = ['#17131a', '#2c2630', '#463c48', '#6e6068', '#a08a80'];
    dot(c, 12, Y - 5, 40, 11, INK);
    for (let i = 0; i < 12; i++) {               // Lederwicklung, schräg
      const x = 15 + i * 3;
      for (let y = -4; y <= 4; y++) dot(c, x + (y + 4 >> 2), Y + y, 2, 1, y < -2 ? '#7a4a2a' : y < 2 ? '#5a3018' : '#38200f');
    }
    for (let y = -8; y <= 8; y++) {              // Knauf
      const w = Math.round(Math.sqrt(72 - y * y));
      dot(c, 9 - w - 1, Y + y, w * 2 + 3, 1, INK);
      if (Math.abs(y) < 8) dot(c, 9 - w + 1, Y + y, w * 2 - 1, 1, iron[y < -4 ? 4 : y < -1 ? 3 : y < 4 ? 2 : 1]);
    }
    dot(c, 6, Y - 2, 6, 5, INK); dot(c, 7, Y - 1, 4, 3, '#8a1410'); dot(c, 7, Y - 1, 2, 1, '#ff6a48');    // Blutstein
    for (let y = -26; y <= 26; y++) {            // Parierstange: die Enden biegen sich zur Klinge
      const a = Math.abs(y), x = 50 + Math.round(Math.pow(a / 26, 3) * 13), w = a > 23 ? 2 : a > 17 ? 4 : 7;
      dot(c, x - 1, Y + y - 1, w + 2, 3, INK);
    }
    for (let y = -26; y <= 26; y++) {
      const a = Math.abs(y), x = 50 + Math.round(Math.pow(a / 26, 3) * 13), w = a > 23 ? 2 : a > 17 ? 4 : 7;
      dot(c, x, Y + y, w, 1, iron[y < -8 ? 3 : y < 8 ? 2 : 1]);
      dot(c, x, Y + y, 1, 1, iron[y < 0 ? 4 : 3]);
    }
    [' ##### ', '#######', '#..#..#', '#..#..#', '###.###', ' ##### ', ' #.#.# '].forEach((row, j) => {
      for (let i = 0; i < 7; i++) if (row[i] !== ' ') dot(c, 50 + i, Y - 3 + j, 1, 1, row[i] === '#' ? (j < 2 ? '#d8c8a8' : '#a8947a') : INK);
    });
    return B.cv;
  }

  // Lichtschein in gerasterten Stufen
  function bakeGlow(rx, ry, col, a) {
    const B = mk(rx * 2, ry * 2), img = B.c.createImageData(rx * 2, ry * 2), [r, gr, b] = rgb(col);
    for (let y = 0; y < ry * 2; y++) for (let x = 0; x < rx * 2; x++) {
      const v = clamp(1 - Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry), 0, 1) * 5;
      img.data.set([r, gr, b, 255 * a * (Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)) / 5], (y * rx * 2 + x) * 4);
    }
    B.c.putImageData(img, 0, 0);
    return B.cv;
  }

  function bake() {
    A = {
      W: mk(PW, PH), back: bakeBack(), hilt: bakeHilt(),
      blade: STEEL.map((cols, i) => bakeBlade(cols, i - 1)),
      front: bakeGlow(56, 40, '#ff8a32', 0.75), eye: bakeGlow(22, 12, '#ff2a14', 0.8), bed: bakeGlow(60, 22, '#c83a14', 0.5),
      crt: Store.get('baalbarian.crt', true),
      tip: Math.floor(Math.random() * 100),
    };
  }

  function glow(c, cv, x, y, a) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = step(a, 8);
    c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2));
    c.restore();
  }

  // Ketten hängen von der Decke und pendeln sacht
  function drawChain(c, x, len, i) {
    for (let n = 0, y = -2; y < len; n++, y += 5) {
      const X = Math.round(x + Math.sin(t * 0.7 + i * 1.9) * 4 * Math.pow(y / len, 2));
      if (n % 2) { dot(c, X, y, 2, 7, '#150e13'); dot(c, X, y + 1, 1, 5, '#3a2420'); }
      else {
        dot(c, X - 2, y, 6, 7, '#150e13'); dot(c, X, y + 2, 2, 3, '#050306');
        dot(c, X - 1, y + 1, 1, 5, '#4a2a22');
      }
    }
  }

  function drawScene(dt) {
    const c = A.W.c, { x0, x1, y: Y, h } = BLADE, fl = flareT < 0 ? 0 : clamp(flareT / CFG.flare, 0, 1);
    const fx = x0 + shown * (x1 - x0), dead = failed;            // fx: so weit ist die Klinge durchgeglüht
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.drawImage(A.back, 0, 0);

    // Baals Augen gehen auf, passend zur letzten Zeile aus load.status
    const open = dead ? 0 : clamp((shown - 0.62) / 0.36, 0, 1);
    if (open > 0 && (fl > 0 || (t + 1.1) % 4.7 > 0.14)) {
      const ek = 0.6 + 0.4 * Math.sin(t * 1.6);
      for (const [ex, ey] of EYES) {
        glow(c, A.eye, ex, ey, open * (fl ? 1 : 0.4 + 0.35 * ek));
        const w = Math.round(3 + 5 * open), eh = open > 0.6 ? 2 : 1;
        dot(c, ex - w / 2, ey - 1, w, eh, open > 0.5 ? '#ff4a24' : '#a01a12');
        if (open > 0.8) dot(c, ex - 1, ey - 1, 3, 1, fl || ek > 0.7 ? '#ffe090' : '#ff8a40');
      }
    }
    [[36, 118], [74, 70], [404, 84], [446, 132]].forEach(([x, len], i) => drawChain(c, x, len, i));

    // Kohlebett: unter der glühenden Hälfte lebt es, davor glimmt es nur
    const boost = 1 + 1.6 * fl;
    for (let x = x0 + 20; x < fx; x += 50) glow(c, A.bed, x, 152, 0.55 + 0.25 * Math.sin(t * 3 + x));
    for (let i = 0; i < 78; i++) {
      const x = 92 + i * 4, lit = !dead && x < fx + 10, hot = noise(i, 1) * 0.5 + 0.5 * Math.sin(t * (1.5 + noise(i, 2) * 2) + i * 2.3);
      const top = 153 - Math.round(noise(i, 5) * 3);
      dot(c, x, top, 4, 160 - top, lit ? (hot > 0.55 ? '#ff5a1e' : hot > 0.1 ? '#a82c10' : '#4a1008') : hot > 0.75 && !dead ? '#4a1008' : '#140b0e');
      dot(c, x, top, 3, 1, lit ? (hot > 0.4 ? '#ffd34a' : '#d04214') : '#2a1614');
    }
    // Flammen hinter der Klinge, am höchsten dort, wo die Glut gerade ankommt
    if (!dead) for (let x = x0 - 8, i = 0; x < fx + 4; x += 5, i++) {
      const near = Math.exp(-Math.abs(fx - x) / 26) * (1 - fl), f = 0.65 + 0.35 * Math.sin(t * 9 + i * 1.7) + 0.2 * Math.sin(t * 23 + i * 4.1);
      const H = Math.round((24 + 30 * near + (8 + 14 * fl) * noise(i, 9)) * f * boost / 3) * 3;
      for (let q = 0; q < H; q += 3) {
        const k = q / H;
        dot(c, x + (k > 0.7 ? 1 : 0) + Math.round(Math.sin(t * 6 + i + q * 0.2) * k), 153 - q, k > 0.7 ? 2 : 4, 3, FLAME[Math.min(4, Math.floor(k * 5))]);
      }
    }

    // Klinge: kalt, darüber spaltenweise die Hitzestufe
    const by = Y - h - 1;
    c.drawImage(A.blade[0], x0, by);
    if (shown > 0) for (let x = x0; x < x1 + 2; x += 2) {
      const d = fx - x;
      if (d < -8) break;
      let lv = d < 0 ? 1 : d < 5 ? 4 : d < 20 ? 3 : d < 62 ? 2 : 1 + (Math.sin(t * 2.2 + x * 0.09) + Math.sin(t * 3.7 - x * 0.21) > 0.2 ? 1 : 0);
      if (dead) lv = Math.min(lv, 1);
      if (fl) lv = Math.max(lv, fl < 0.12 ? 3 : 4);
      c.drawImage(A.blade[lv], x - x0, 0, 2, h * 2 + 3, x, by, 2, h * 2 + 3);
    }
    // Runen: flammen auf, wenn die Glut sie erreicht
    for (const r of RUNES) {
      const d = fx - r.x - 5;
      rune(c, r, 0, Y, d < 0 || dead ? '#0c0c12' : fl > 0.12 ? '#c83a14' : d < 14 ? '#ffffff' : Math.sin(t * 3 + r.x) > -0.4 ? '#ffe48a' : '#ffb84a');
    }
    c.drawImage(A.hilt, x0 - 60, Y - 30);
    if (!dead && shown > 0) glow(c, A.front, fx, Y, 0.75 + 0.25 * Math.sin(t * 13) + fl);

    // Funken springen von der Glutkante
    if (!dead && Math.random() < dt * (fl ? 400 : 45)) {
      for (let n = fl ? 6 : 1; n--;) sparks.push({ x: fl ? x0 + Math.random() * (x1 - x0) : fx, y: Y - 6 + Math.random() * 10, vx: -50 + Math.random() * 110, vy: -40 - Math.random() * 90, l: 0.4 + Math.random() * 0.5 });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.l -= dt; s.vy += 190 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.l <= 0) { sparks.splice(i, 1); continue; }
      dot(c, s.x, s.y, 1, s.l > 0.4 ? 2 : 1, s.l > 0.45 ? '#fff0c0' : s.l > 0.2 ? '#ffb84a' : '#d04214');
    }
    // Glut steigt überall auf
    for (let i = 0; i < (dead ? 8 : 34); i++) {
      const p = (t * (0.06 + (i % 7) * 0.014) + i * 0.173) % 1;
      c.globalAlpha = step(1 - p, 4);
      dot(c, 90 + (i * 97.3) % 320 + Math.sin(t * 0.8 + i) * 10, 158 - p * 170, i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 3 ? '#ff8a32' : '#ffd34a');
    }
    c.globalAlpha = 1;
  }

  /* ---------- Bildschirm ---------- */
  function wrap(str, maxW, scale) {
    const out = [];
    let line = '';
    for (const w of str.split(' ')) {
      const nx = line ? line + ' ' + w : w;
      if (line && PixelFont.measure(ctx, nx, scale) > maxW) { out.push(line); line = w; } else line = nx;
    }
    return line ? [...out, line] : out;
  }

  function drawTexts(fl) {
    if (typeof tr === 'undefined') return;
    const say = (s, x, y, scale, color, o) => PixelFont.draw(ctx, s, x, y, { scale, color, outline: INK, align: 'center', baseline: 'middle', ...o });
    // Schriftzug: kaltes Eisen, das mit der Klinge durchglüht
    const logo = tr('title.logo'), cx = VIEW_W / 2, lw = PixelFont.measure(ctx, logo, 7), ly = 190;
    say(logo, cx, ly, 7, LOGO_COLD);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, cx - lw / 2 + lw * (failed ? 0 : shown), VIEW_H); ctx.clip();
    say(logo, cx, ly, 7, LOGO_HOT);
    ctx.restore();

    ctx.globalAlpha *= step(1 - fl * 4);
    if (failed) {
      say(tr('load.failed'), cx, 386, 2, '#ff7a6a');
      say(tr('load.retry'), cx, 414, 2, '#c8b8a0');
      return;
    }
    if (askT >= 0) {                     // bereit: statt der Statuszeile die Bitte um eine Taste
      const wait = t - askT, a = ctx.globalAlpha;
      ctx.globalAlpha = a * step(wait * 3);
      say(tr('wake.title'), cx, 380, 3, '#ffd9a0');
      if (flareT >= 0 || wait % 1.2 < 0.86) say(tr('wake.prompt'), cx, 410, 2, '#ffd34a');
      if (!Sfx.muted) say(tr('wake.sound'), cx, 432, 1, '#8a7a68');
      ctx.globalAlpha = a;
    } else {
      const lines = tr('load.status'), x0 = 180, x1 = 820;
      say(lines[Math.min(lines.length - 1, Math.floor(shown * lines.length))], x0, 382, 2, '#ffb35a', { align: 'left', shadow: '#3a0c06' });
      say(tr('load.percent', { n: fmtInt(Math.floor(shown * 100)) }), x1, 382, 2, '#a8806a', { align: 'right' });
    }

    // Ratschlag: dieselben Sätze wie nach dem Tod; sie nennen Tasten, brauchen also Controls und Pad
    if (typeof Controls === 'undefined' || typeof Pad === 'undefined') return;
    const tips = tr('over.tips'), n = Math.floor(t / CFG.tipEvery), q = t - n * CFG.tipEvery;
    ctx.globalAlpha *= step(Math.min(q, CFG.tipEvery - q) * 3);
    say(tr('load.tip'), cx, 458, 1, '#c84a30');
    wrap(tips[(A.tip + n) % tips.length], 760, 2).forEach((l, i) => say(l, cx, 480 + i * 22, 2, '#c8b8a0'));
  }

  function draw(dt) {
    if (!config) {                       // ohne js/config.js bleibt es schwarz; nur ein Fehlschlag wird gemeldet
      if (!failed) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#040206'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#c8b8a0'; ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
      FAIL_RAW.forEach((s, i) => ctx.fillText(s, canvas.width / 2, canvas.height / 2 + i * 32));
      return;
    }
    if (!A) bake();
    const k = fitScreen(canvas), fl = flareT < 0 ? 0 : clamp(flareT / CFG.flare, 0, 1);
    drawScene(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = step(t / 0.35) * step((1 - fl) / 0.45);       // Einblenden, am Ende stufig ins Schwarz
    ctx.drawImage(A.W.cv, 0, 0, PW * k, PH * k);
    ctx.save();
    ctx.setTransform(k / 2, 0, 0, k / 2, 0, 0);
    drawTexts(fl);
    ctx.restore();
    if (fl > 0.14 && fl < 0.54) {         // Blitz im Moment des Schlags (Sfx.ignite)
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = step(1 - Math.abs(fl - 0.34) / 0.2) * 0.6;
      ctx.fillStyle = '#ff9a4a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    if (A.crt) {                         // Röhren-Filter wie im Spiel (setScale in js/render.js)
      const dark = Math.max(1, Math.floor(k / 3));
      ctx.fillStyle = `rgba(0,0,0,${k <= 2 ? 0.22 : 0.32})`;
      for (let y = 0; y < PH; y++) ctx.fillRect(0, (y + 1) * k - dark, PW * k, dark);
    }
  }

  // Tempo der Glut (Anteil je Sekunde): träge genug, um weich zu wirken, ohne am Ende zu kriechen
  const pace = (v) => Math.min(1 / CFG.minFill, Math.max(0.2, v));

  function loop(now) {
    if (over) return;
    const real = Math.min(0.5, Math.max(0, (now - last) / 1000)), dt = Math.min(0.1, real);   // Funken in kleinen Schritten
    last = now;
    t += real;
    if (flareT >= 0) flareT += real;
    if (typeof Sprites !== 'undefined' && part.sheets < 1) part.sheets = Sprites.loaded;
    const want = Object.keys(part).reduce((n, id) => n + part[id] * CFG.share[id], 0);
    // weich hinterher, aber nie schneller als minFill; am Ende genau 1
    if (!failed) shown = Math.min(want > 0.999 ? 1 : want, shown + pace((want - shown) * 6) * real);
    try { draw(dt); } catch (e) { console.warn('[loader]', e); }
    requestAnimationFrame(loop);
  }

  canvas.setAttribute('aria-busy', 'true');
  requestAnimationFrame(loop);
  setTimeout(run, 0);
  // von js/game.js am Ende gerufen: fn(code) startet die Spielschleife, code = Taste, die den Ladebildschirm beendet hat
  return { ready(fn) { boot = fn; }, get progress() { return shown; }, get waiting() { return askT >= 0 && !over; } };
})();
