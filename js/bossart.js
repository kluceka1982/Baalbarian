'use strict';

/* =========================================================
   Zeichnungen der Bosse (Logik: js/bosses.js)
   Jeder Boss wird in Welteinheiten mit Canvas-Pfaden gezeichnet;
   js/render.js backt das Ergebnis danach wie die übrigen Figuren
   (harte Kanten, 15-Bit-Farben, dunkle Kontur, weißer Treffer-Blitz).
   Leuchten, Fäden und Schatten kommen ungebacken darüber (front)
   bzw. darunter (back). Licht fällt von oben rechts.

   makeBossArt(H) bekommt Hilfen aus js/render.js und liefert
     back(c, b, t), body(c, b, t), front(c, b, t)   je Boss
     sprite(c, b, t)      Boss aus Sprite-Bögen (assets/sprites/, erzeugt von
                          tools/sprite-generator.js); false = Code-Zeichnung
     portrait(id)         Bildnis aus Sprites für den Abspann (oder null)
     shot(c, s, t)        Geschosse der Bosse
     hazard(c, h, t, warnOnly)   Gefahren der Bosse
   ========================================================= */

function makeBossArt(H) {
  const { snap, box, pixEllipse, glow, outlineRing } = H;
  const L = () => H.layers();
  const G = GROUND_Y;

  /* ---------------- Zeichenhelfer ---------------- */
  function poly(c, col, pts) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fill();
  }
  function oval(c, col, x, y, rx, ry, rot = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
    c.fill();
  }
  function rect(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function limb(c, col, w, pts) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  function bend(c, col, w, x0, y0, cx, cy, x1, y1) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  }
  const mix = (a, b, k) => a + (b - a) * k;
  // Zittern eines Bosses: ein Wert je Bild und Boss, damit Körper, Augen und Glühen gemeinsam zittern
  // (frameNo zählt begin() hoch, das render.js vor jedem Boss aufruft)
  let frameNo = 0;
  const shakeMemo = new WeakMap();
  const shakeOf = (b) => {
    if (!b.shake) return 0;
    const m = shakeMemo.get(b);
    if (m && m.f === frameNo) return m.v * b.shake;
    const v = Math.random() * 2 - 1;
    shakeMemo.set(b, { f: frameNo, v });
    return v * b.shake;
  };
  const blinkOn = (t, hz = 8) => Math.floor(t * hz) % 2 === 0;

  // brennender Schädel (Geschoss, auch in der Hand des Götzen)
  function skull(c, x, y, r, spin, t) {
    c.save();
    c.translate(x, y);
    c.rotate(spin || 0);
    oval(c, '#e8dcc8', 0, -2, r, r * 0.9);
    oval(c, '#b8ac98', r * 0.25, r * 0.15, r * 0.7, r * 0.6);
    rect(c, '#e8dcc8', -r * 0.55, r * 0.4, r * 1.1, r * 0.5);
    oval(c, '#1a0c0c', -r * 0.38, -r * 0.1, r * 0.28, r * 0.32);
    oval(c, '#1a0c0c', r * 0.38, -r * 0.1, r * 0.28, r * 0.32);
    rect(c, '#1a0c0c', -2, r * 0.25, 4, r * 0.25);
    for (let i = -2; i <= 2; i++) rect(c, '#1a0c0c', i * r * 0.2 - 1, r * 0.55, 2, r * 0.3);
    c.restore();
  }

  /* =========================================================
     Blutgötze
     ========================================================= */
  const STONE = { dk: '#2e2a34', md: '#4a4450', lt: '#6a6270', hi: '#8a8090' };

  // Arm des Götzen (vorn, zum Barbaren): Ruhe, Wurf, Faust erhoben, Faust aufgeschlagen
  const IDOL_SWEEP = {
    sweepWind: { ex: -80, ey: -192, hx: -28, hy: -220 },
    sweep: { ex: -176, ey: -180, hx: -252, hy: -104 },
    sweepLow: { ex: -172, ey: -132, hx: -224, hy: -12 },
  };
  function goetzeArm(b) {
    const rest = { ex: -152, ey: -172, hx: -152, hy: -104 };
    let tg = rest, k = 0;
    if (b.sweep) { tg = IDOL_SWEEP[b.sweep]; k = 1; }
    else if (b.act === 'slump' || b.act === 'slumpIn' || b.act === 'slumpOut') { tg = { ex: -188, ey: -150, hx: -196, hy: -24 - b.sink }; k = clamp(b.sink / SEAL.sink, 0, 1); }
    else if (b.fist > 0) { tg = { ex: -178, ey: -300, hx: -205, hy: -385 }; k = b.fist; }
    else if (b.fist < 0) { tg = { ex: -188, ey: -150, hx: -196, hy: -34 }; k = -b.fist; }
    else if (b.arm > 0) { tg = { ex: -172, ey: -250, hx: -176, hy: -332 }; k = b.arm; }
    return { sx: -100, sy: -232, ex: mix(rest.ex, tg.ex, k), ey: mix(rest.ey, tg.ey, k), hx: mix(rest.hx, tg.hx, k), hy: mix(rest.hy, tg.hy, k) };
  }

  function goetzeBody(c, b, t) {
    const p2 = b.phase > 0 || b.dead;
    const rise = (1 - b.introK) * 440;
    const sink = (b.dead ? Math.pow(b.dieT, 2) * 34 : 0) + (b.sink || 0);
    c.save();
    c.beginPath(); c.rect(b.x - 420, -200, 840, G + 8 + 200); c.clip();
    c.translate(b.x + shakeOf(b), G + rise + sink);

    // hinterer Arm ruht auf dem Sockel
    limb(c, STONE.dk, 46, [100, -232, 150, -170, 152, -104]);
    oval(c, STONE.md, 152, -100, 30, 26);

    // Sockel mit Blutrunen
    rect(c, STONE.dk, -156, -66, 312, 66);
    rect(c, STONE.md, -156, -66, 312, 12);
    rect(c, STONE.hi, -150, -66, 300, 4);
    for (let i = 0; i < 6; i++) {
      const rx = -128 + i * 50;
      rect(c, p2 ? '#c8281e' : '#7a1414', rx, -42, 18, 4);
      rect(c, p2 ? '#c8281e' : '#7a1414', rx + 7, -48, 4, 20);
    }

    // Rumpf: Licht von rechts oben
    poly(c, STONE.md, [-112, -64, 112, -64, 96, -252, -96, -252]);
    poly(c, STONE.lt, [10, -64, 112, -64, 96, -252, 20, -252]);
    poly(c, STONE.dk, [-112, -64, -70, -64, -60, -252, -96, -252]);
    rect(c, STONE.hi, 22, -250, 70, 4);
    // Brust-Siegel
    c.lineWidth = 6; c.strokeStyle = p2 ? '#ff3a2a' : '#8a1a1a';
    c.beginPath(); c.arc(0, -168, 28, 0, Math.PI * 2); c.stroke();
    poly(c, p2 ? '#ff3a2a' : '#8a1a1a', [0, -196, 10, -168, 0, -140, -10, -168]);
    // Risse (Phase 2)
    if (p2) {
      limb(c, '#140c10', 4, [-60, -240, -40, -200, -56, -160, -30, -110]);
      limb(c, '#140c10', 4, [70, -230, 50, -190, 74, -140]);
      limb(c, '#ff5a2a', 2, [-60, -240, -40, -200, -56, -160]);
    }
    // Schultern
    oval(c, STONE.md, -104, -236, 42, 30);
    oval(c, STONE.lt, 104, -236, 42, 30);
    oval(c, STONE.hi, 112, -250, 20, 8);

    // Kopf
    poly(c, STONE.md, [-74, -262, 74, -262, 70, -398, -70, -398]);
    poly(c, STONE.lt, [10, -262, 74, -262, 70, -398, 14, -398]);
    rect(c, STONE.hi, 16, -396, 52, 4);
    // Hörner
    poly(c, STONE.dk, [-70, -384, -54, -398, -96, -442, -128, -436, -104, -420]);
    poly(c, STONE.lt, [70, -384, 54, -398, 96, -442, 128, -436, 104, -420]);
    rect(c, STONE.hi, 100, -440, 22, 4);
    // Stirnwulst, Augenhöhlen, Nase, Maul
    rect(c, STONE.dk, -82, -356, 164, 18);
    rect(c, STONE.hi, 0, -356, 80, 4);
    rect(c, '#140c10', -48, -336, 34, 22);
    rect(c, '#140c10', 14, -336, 34, 22);
    poly(c, STONE.dk, [-8, -320, 8, -320, 14, -292, -14, -292]);
    rect(c, '#140c10', -44, -286, 88, 20);
    for (let i = 0; i < 6; i++) rect(c, '#d8d0c0', -40 + i * 15, -286, 6, i % 2 ? 8 : 12);
    if (p2) {
      limb(c, '#140c10', 4, [30, -398, 22, -360, 40, -320]);
      limb(c, '#ff5a2a', 2, [30, -398, 22, -360]);
    }

    // vorderer Arm (Wurf / Faustschlag)
    const a = goetzeArm(b);
    limb(c, STONE.md, 48, [a.sx, a.sy, a.ex, a.ey]);
    limb(c, STONE.lt, 42, [a.ex, a.ey, a.hx, a.hy]);
    oval(c, STONE.lt, a.hx, a.hy, 34, 30);
    oval(c, STONE.hi, a.hx + 8, a.hy - 12, 14, 8);
    rect(c, STONE.dk, a.hx - 24, a.hy + 4, 48, 4);
    if (b.act === 'throwWind' && b.arm > 0.3) skull(c, a.hx, a.hy - 40, 14, 0, t);
    c.restore();
  }

  /* ---- Götze als Sprite (assets/sprites/idol.png, idolarm.png) ----
     Bilddateien werden nie ausgelesen (file://): direkt zeichnen, Treffer-Blitz über die
     weiße Silhouette, Verblassen per Bayer-Maske. Fehlt ein Bogen, gilt die Code-Zeichnung. */
  // Sprite an einem Fußpunkt zeichnen (Einheiten); im Todeskampf per Bayer-Maske verblassend
  function spr(c, s, x, y, b) {
    if (!s) return;
    const a = b && b.dead ? clamp(((b.D.dieT || BOSS.dieT) - b.dieT) / 1.0, 0, 1) : 1;
    if (a < 1) H.drawSpriteDissolve(c, s, x, y, a);
    else H.drawSpriteAt(c, s, x, y);
  }
  // nur oberhalb des Bodens zeichnen (Auftauchen, Versinken)
  function clipGround(c, fn) {
    c.save();
    c.beginPath(); c.rect(Arena.l - 400, -200, Arena.r - Arena.l + 800, G + 8 + 200); c.clip();
    fn();
    c.restore();
  }
  // Bildnis für den Abspann aus mehreren Sprites (x/y in Bildpixeln relativ zum Fußpunkt), ohne Auslesen;
  // crop = [x0, y0, x1, y1]: nur dieser Ausschnitt
  function composePortrait(layers, scale, crop) {
    layers = layers.filter((l) => l.s);
    if (!layers.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const l of layers) {
      const lx = l.x - l.s.ax, ly = l.y - l.s.ay;
      x0 = Math.min(x0, lx); y0 = Math.min(y0, ly);
      x1 = Math.max(x1, lx + l.s.cv.width); y1 = Math.max(y1, ly + l.s.cv.height);
    }
    if (crop) [x0, y0, x1, y1] = crop;
    const full = document.createElement('canvas');
    full.width = x1 - x0; full.height = y1 - y0;
    const fc = full.getContext('2d');
    for (const l of layers) fc.drawImage(l.s.cv, l.x - l.s.ax - x0, l.y - l.s.ay - y0);
    if (scale === 1) return full;
    const out = document.createElement('canvas');
    out.width = Math.ceil(full.width * scale); out.height = Math.ceil(full.height * scale);
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = false;
    oc.drawImage(full, 0, 0, out.width, out.height);
    return out;
  }

  const IDOL_SHOULDER = [-100, -232];            // Schulter in Einheiten (Götze schaut nach links)
  const IDOL_SHOULDER_SLUMP = [-138, -218];      // vornübergesackt (IDOL_LEAN in tools/sprite-generator.js)
  const idolReady = () => Sprites.has('idol', 'body0') && Sprites.has('idolarm', 'rest');
  const idolSlumped = (b) => (b.sink || 0) > SEAL.sink * 0.4 && Sprites.has('idol', 'slump0');

  function goetzeArmFrame(b) {
    if (idolSlumped(b)) return 'fistSlam';
    if (b.sweep && Sprites.has('idolarm', b.sweep)) return b.sweep;
    if (b.fist < 0) return 'fistSlam';
    if (b.fist > 0.5) return 'fistUp';
    if (b.fist > 0) return 'raise';
    if (b.act === 'throwWind' && b.arm > 0.6) return 'throw';
    return b.arm > 0.25 ? 'raise' : 'rest';
  }

  function goetzeSprite(c, b, t) {
    if (!idolReady()) return false;
    const p2 = b.phase > 0 || b.dead;
    const rise = (1 - b.introK) * 440, sink = (b.dead ? Math.pow(b.dieT, 2) * 34 : 0) + (b.sink || 0);
    const x = b.x + shakeOf(b), y = G + rise + sink;
    const o = { flip: true, white: b.flash > 0 };
    const slump = idolSlumped(b);
    const body = Sprites.get('idol', (slump ? 'slump' : p2 ? 'cracked' : 'body') + (Math.floor(b.anim * (slump ? 3 : 1.6)) % 2), o);
    const arm = Sprites.get('idolarm', goetzeArmFrame(b), o);
    const sh = slump ? IDOL_SHOULDER_SLUMP : IDOL_SHOULDER;
    clipGround(c, () => {
      spr(c, body, x, y, b);
      spr(c, arm, x + sh[0], y + sh[1], b);
    });
    return true;
  }

  // Bildnis für den Abspann: Körper und ruhender Arm, auf halbe Größe verkleinert
  function goetzePortrait() {
    if (!idolReady()) return null;
    return composePortrait([
      { s: Sprites.get('idol', 'body0', { flip: true }), x: 0, y: 0 },
      { s: Sprites.get('idolarm', 'rest', { flip: true }), x: IDOL_SHOULDER[0] / 2, y: IDOL_SHOULDER[1] / 2 },
    ], 0.5);
  }

  /* ---- Spinnenkönigin als Sprite (queen.png), Fußpunkt = Körpermitte ---- */
  function queenFrame(b) {
    if (b.dead) return 'dead';
    const n = (hz, k) => Math.floor(b.anim * hz) % k;
    if (!b.ground) {
      if (b.mode === 'phase' && !b.thread) return 'fall';         // stürzt herab
      if (b.act === 'stab') return b.st < 0.06 ? 'stab' : 'stabWind';
      if (b.stabAt !== undefined && b.anim - b.stabAt < 0.2) return 'stab';
      if (b.act === 'spit') return 'spit';
      return 'hang' + [0, 1, 2, 1][n(3, 4)];
    }
    switch (b.act) {
      case 'leapWind': return 'crouch';
      case 'sprayWind': return 'spray';
      case 'lay': return 'lay';
      case 'leap': return b.lt < 0.42 ? 'leap' : 'fall';
      case 'stuck': return 'stuck' + n(5, 2);
      default: return 'walk' + n(8, 4);
    }
  }
  // Augen je Haltung (Einheiten vor und unter der Mitte), für den Schein
  const QUEEN_EYES = { hang: [83, 15], spit: [83, -12], stabWind: [84, -8], stab: [81, 20], walk: [84, -16], crouch: [83, -14], spray: [81, -36], lay: [84, -16], leap: [82, -18], fall: [83, 10], stuck: [84, -11] };
  function queenSprite(c, b, t) {
    if (!Sprites.has('queen', 'walk0')) return false;
    spr(c, Sprites.get('queen', queenFrame(b), { flip: b.facing < 0, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' }), b.x + shakeOf(b), b.y, b);
    return true;
  }
  const queenPortrait = () => (Sprites.has('queen', 'hang0') ? composePortrait([{ s: Sprites.get('queen', 'hang0', { flip: true }), x: 0, y: 0 }], 1, [-63, -60, 79, 56]) : null);
  // Wappen am Lebensbalken: nur Haupt und Krone, sonst bleibt von der ganzen Spinne bei 30 Pixeln nichts erkennbar
  const queenCrest = () => (Sprites.has('queen', 'stab') ? composePortrait([{ s: Sprites.get('queen', 'stab', { flip: true }), x: 0, y: 0 }], 1, [-54, -34, -4, 16]) : null);

  /* ---- Vharog als Sprite (vharog.png), Fußpunkt = Boden ---- */
  function vharogFrame(b) {
    if (b.dead) return 'dead';
    switch (b.act) {
      case 'clawWind': case 'claw': case 'swipeWind': case 'shriekWind': case 'shriek':
      case 'chargeWind': case 'charge': case 'stunned': case 'stagger':
        return b.act;
      case 'recover': return b.slam > 0 ? 'swipe' : 'walk0';
    }
    return b.vx ? 'walk' + (Math.floor((b.walkT || 0) * 6) % 4) : 'walk0';
  }
  function vharogSprite(c, b, t) {
    if (!Sprites.has('vharog', 'walk0')) return false;
    const sink = b.dead ? Math.min(60, b.dieT * b.dieT * 12) : 0;
    clipGround(c, () => spr(c, Sprites.get('vharog', vharogFrame(b), { flip: b.facing < 0, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' }), b.x + shakeOf(b), G + sink, b));
    return true;
  }
  const vharogPortrait = () => (Sprites.has('vharog', 'walk0') ? composePortrait([{ s: Sprites.get('vharog', 'walk0', { flip: true }), x: 0, y: 0 }], 0.7) : null);   // hoch und schmal: kleiner, damit er neben den anderen nicht übergroß wirkt
  // Wappen am Lebensbalken: nur das gehörnte Haupt
  const vharogCrest = () => (Sprites.has('vharog', 'walk0') ? composePortrait([{ s: Sprites.get('vharog', 'walk0', { flip: true }), x: 0, y: 0 }], 1, [-41, -109, -5, -73]) : null);

  /* ---- Baal: Thron, sitzend und Krieger ganz als Sprites; die wahre Gestalt mit
     Rumpf und Fäusten als Sprites, die Arme dazwischen im Code (Code-Zeichnung gebacken) ---- */
  const baalSprites = () => Sprites.has('baal', 'sit') && Sprites.has('baalthrone', 'intact') && Sprites.has('baalcolossus', 'torso') && Sprites.has('baalfist', 'fist');
  const baalOff = (b) => b.slump * (BAAL.heartLo - BAAL.heartHi) + (1 - (b.rise === undefined ? 1 : b.rise)) * 200 + (b.dead ? b.dieT * b.dieT * 26 : 0);

  function baalWarriorFrame(b) {
    switch (b.act) {
      case 'comboWind': return b.combo % 2 ? 'comboWind2' : 'comboWind';
      case 'combo': case 'stompWind': case 'rowWind': case 'stagger': return b.act;
    }
    return b.vx ? (Math.floor((b.walkT || 0) * 5) % 2 ? 'walk1' : 'walk0') : 'walk0';
  }
  function baalSprite(c, b, t) {
    if (!baalSprites() || b.form === 'colossus') return false;
    const o = { white: b.flash > 0 };
    if (b.form === 'throne') {
      spr(c, Sprites.get('baalthrone', 'intact'), 960, G, b);
      spr(c, Sprites.get('baal', b.hand > 0.3 ? 'sitCast' : 'sit', o), b.x + shakeOf(b), G, b);
    } else {
      spr(c, Sprites.get('baalthrone', 'broken'), 960, G, b);
      spr(c, Sprites.get('baal', baalWarriorFrame(b), { ...o, flip: b.facing < 0 }), b.x + shakeOf(b), b.y, b);
    }
    return true;
  }
  // wahre Gestalt: Trümmer und Rumpf unter den (gebackenen) Armen, Fäuste darüber
  function baalUnder(c, b, t) {
    if (!baalSprites() || b.form !== 'colossus') return;
    spr(c, Sprites.get('baalthrone', 'broken'), 960, G, b);
    clipGround(c, () => spr(c, Sprites.get('baalcolossus', b.act === 'orbWind' ? 'roar' : 'torso', { white: b.flash > 0 }), 960 + shakeOf(b), G + baalOff(b), b));
  }
  function baalOver(c, b, t) {
    if (!baalSprites() || b.form !== 'colossus') return;
    const off = baalOff(b);
    for (const f of b.fists) {
      const x = f.s === 'up' ? 960 + f.side * 280 : f.x;
      const y = f.s === 'stuck' ? G - 36 : f.s === 'raise' ? G - 330 + off : G - 150 + off;
      spr(c, Sprites.get('baalfist', 'fist', { flip: f.side < 0, white: b.flash > 0 }), x + (f.s === 'stuck' ? 0 : shakeOf(b)), y, b);
    }
  }
  const baalPortrait = () => (baalSprites() ? composePortrait([
    { s: Sprites.get('baalthrone', 'intact'), x: 0, y: 0 },
    { s: Sprites.get('baal', 'sit'), x: 0, y: 0 },
  ], 0.5) : null);

  function goetzeFront(c, b, t) {
    if (b.dead && b.dieT > 2.2) return;
    const p2 = b.phase > 0;
    const rise = (1 - b.introK) * 440, sink = (b.dead ? b.dieT * b.dieT * 34 : 0) + (b.sink || 0);
    const y = G - 325 + rise + sink;
    if (y > G) return;
    // erloschen, sobald der Sprite vornübersackt (gleiche Bedingung wie goetzeSprite); ohne Sprites wie bisher
    const slump = idolReady() ? idolSlumped(b) : b.act === 'slump' || b.act === 'slumpIn' || b.act === 'slumpOut';
    // glühende Augen (vornübergesackt erloschen)
    const k = 0.75 + 0.25 * Math.sin(t * (p2 ? 9 : 4));
    if (!slump) {
      glow(c, L().fireGlow, b.x - 31, y, p2 ? 90 : 60, p2 ? 70 : 46, k);
      glow(c, L().fireGlow, b.x + 31, y, p2 ? 90 : 60, p2 ? 70 : 46, k);
      if (!idolReady()) {      // im Sprite sind die Augen schon gemalt
        box(c, b.x - 38, y - 4, 12, 6, p2 ? '#ffd34a' : '#ff3a2a');
        box(c, b.x + 26, y - 4, 12, 6, p2 ? '#ffd34a' : '#ff3a2a');
      }
    }
    // Brustsiegel: glüht mit jedem Riss stärker; offen pulsiert es weit sichtbar
    if (slump) {
      const beat = 0.75 + 0.25 * Math.abs(Math.sin(t * 7));
      glow(c, L().redAura, b.x - 20, G - 158 + rise + sink, 190 * beat, 170 * beat, 0.9);
      glow(c, L().fireGlow, b.x - 20, G - 158 + rise + sink, 90 * beat, 90 * beat, 0.8);
    } else {
      const crack = (b.cracks || 0) / SEAL.cracks;
      const a = (p2 ? 0.25 : 0) + crack * 0.5;
      if (a > 0) glow(c, L().redAura, b.x, G - 168 + rise + sink, 110 + 60 * crack, 110 + 60 * crack, a + 0.15 * Math.sin(t * (6 + crack * 8)));
    }
    // Glut in der Wurfhand
    if (b.act === 'throwWind' && b.arm > 0.3) {
      const a = goetzeArm(b);
      glow(c, L().fireGlow, b.x + a.hx, G + a.hy - 40, 90, 90, 1);
    }
    // Blutsichel: die ausholende Hand glüht rot
    if (b.act === 'sickleWind') glow(c, L().redAura, b.x - 40, G - 220, 120, 120, 0.4 + 0.4 * Math.abs(Math.sin(t * 14)));
    // Ankündigung des Faustschlags: Schatten am Boden
    if (b.act === 'slamWind') {
      c.save(); c.globalAlpha = 0.35 + 0.3 * b.fist;
      pixEllipse(c, b.x - 196, G + 2, 40 + 30 * b.fist, 6, '#000000');
      c.restore();
    }
  }

  /* =========================================================
     Spinnenkönigin
     ========================================================= */
  const SPIDER = { body: '#2e1a30', mid: '#4a2a4a', hi: '#6a3a64', leg: '#1e1420', legHi: '#3a2438', mark: '#c83a3a', bone: '#d8c8a0' };

  function queenLegs(c, b, t, front) {
    const f = b.facing;
    const ground = b.ground;
    const stuck = b.act === 'stuck';
    const curl = b.dead ? Math.min(1, b.dieT * 0.8) : 0;
    for (let i = 0; i < 4; i++) {
      for (const side of front ? [1] : [-1]) {
        const bx = b.x + f * (30 - i * 16), by = b.y + 6;
        const spread = (i - 1.5) * 46 * f + side * 6;
        let kx, ky, fx, fy;
        if (ground) {
          const ph = Math.sin(b.anim * 8 + i * 1.7 + (side > 0 ? 0 : Math.PI));
          const walk = b.act === 'walk' ? ph * 12 : 0;
          const wide = stuck ? 1.35 : 1;
          fx = b.x + spread * 2.2 * wide + walk; fy = G;
          kx = b.x + spread * 1.6 * wide; ky = b.y - 50 - (stuck ? 10 : 0) + Math.abs(walk) * 0.5;
        } else {
          // hängend: Beine baumeln und greifen nach unten
          const sw = Math.sin(b.anim * 2.4 + i) * 10;
          kx = b.x + spread * 1.4; ky = b.y - 24 + sw * 0.4;
          fx = b.x + spread * 1.6 + sw; fy = b.y + 70 + i * 6 - Math.abs(spread) * 0.2;
          if (b.act === 'stab') { fy = G - 10; fx = b.x + spread * 0.8; }
        }
        if (curl) { fx = mix(fx, b.x + spread * 0.4, curl); fy = mix(fy, b.y - 40, curl); kx = mix(kx, b.x + spread * 0.7, curl); ky = mix(ky, b.y - 70, curl); }
        limb(c, front ? SPIDER.legHi : SPIDER.leg, 8, [bx, by, kx, ky, fx, fy]);
        oval(c, front ? SPIDER.mid : SPIDER.leg, kx, ky, 6, 6);
      }
    }
  }

  function queenBody(c, b, t) {
    const f = b.facing;
    c.save();
    c.translate(shakeOf(b), 0);
    queenLegs(c, b, t, false);
    // Hinterleib mit Sanduhr-Zeichnung und Stacheln
    const ax = b.x - f * 54, ay = b.y - 8;
    oval(c, SPIDER.body, ax, ay, 66, 50);
    oval(c, SPIDER.mid, ax + 10, ay - 16, 46, 26);
    oval(c, SPIDER.hi, ax + 20, ay - 30, 18, 8);
    poly(c, SPIDER.mark, [ax - 14, ay - 4, ax + 14, ay - 4, ax, ay + 10, ax + 14, ay + 26, ax - 14, ay + 26, ax, ay + 10]);
    for (let i = 0; i < 4; i++) {
      const sx = ax - f * 40 + f * i * 22;
      poly(c, SPIDER.bone, [sx - 5, ay - 40 + Math.abs(i - 1.5) * 4, sx + 5, ay - 40 + Math.abs(i - 1.5) * 4, sx + f * 6, ay - 62 + Math.abs(i - 1.5) * 6]);
    }
    // Kopfbrust mit Knochenkrone
    const hx = b.x + f * 28, hy = b.y + 6;
    oval(c, SPIDER.body, hx, hy, 42, 32);
    oval(c, SPIDER.mid, hx + f * 6, hy - 12, 30, 16);
    for (let i = 0; i < 5; i++) {
      const cx = hx - 24 + i * 12;
      poly(c, SPIDER.bone, [cx - 5, hy - 26, cx + 5, hy - 26, cx, hy - 44 - (i === 2 ? 10 : i % 2 ? 0 : 5)]);
    }
    // Giftklauen
    const open = b.act === 'spit' || b.act === 'sprayWind' || b.act === 'stab' || b.act === 'leapWind' ? 1 : 0;
    poly(c, '#e8dcc8', [hx + f * 30, hy + 14, hx + f * 38, hy + 14, hx + f * (44 + open * 6), hy + 40, hx + f * 32, hy + 30]);
    poly(c, '#e8dcc8', [hx + f * 18, hy + 18, hx + f * 26, hy + 18, hx + f * (28 + open * 6), hy + 42, hx + f * 18, hy + 32]);
    queenLegs(c, b, t, true);
    c.restore();
  }

  const ROOF_H = 150;
  let queenRoof = null;
  function bakeQueenRoof() {
    return (queenRoof = H.makeLayer(ARENA_W, ROOF_H, (c) => {
      const r = mulberry32(977);
      c.lineCap = 'butt'; c.lineWidth = 2;
      // Radnetze, die von oben hereinhängen: Speichen, dazwischen durchhängende Fäden
      for (let k = 0; k < 7; k++) {
        const cx = 130 + k * 276 + (r() - 0.5) * 70, cy = -6 + r() * 14, rad = 92 + r() * 44, n = 9, pts = [];
        for (let i = 0; i < n; i++) { const a = Math.PI * (0.02 + 0.96 * i / (n - 1)) + (r() - 0.5) * 0.12, l = rad * (i === 0 || i === n - 1 ? 1.5 : 0.8 + r() * 0.35); pts.push([Math.cos(a) * l, Math.sin(a) * l]); }
        c.strokeStyle = '#6a7284';
        for (const [x, y] of pts) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + x, cy + y); c.stroke(); }
        for (let q = 0.2, j = 0; q < 1; q += 0.155, j++) {
          c.strokeStyle = j % 2 ? '#8e96a8' : '#b4bccc';
          c.beginPath();
          pts.forEach(([x, y], i) => {
            const X = cx + x * q, Y = cy + y * q;
            if (!i) { c.moveTo(X, Y); return; }
            const [ox, oy] = pts[i - 1];
            c.quadraticCurveTo(cx + (x + ox) / 2 * q * 0.86, cy + (y + oy) / 2 * q * 0.86, X, Y);
          });
          c.stroke();
        }
      }
      // lose Fäden, daran Tautropfen, Gebein und kleine Kokons
      for (let i = 0; i < 26; i++) {
        const x = snap(r() * ARENA_W), l = 30 + r() * 86;
        box(c, x, 0, 2, l, '#7c8496');
        for (let y = 12; y < l; y += 14 + r() * 16) box(c, x, y, 2, 2, '#eef2f8');
        if (i % 4 === 0) { pixEllipse(c, x + 1, l + 8, 7, 12, '#2a2c38'); pixEllipse(c, x + 1, l + 8, 6, 11, '#8a90a0'); for (let y = -6; y < 9; y += 5) box(c, x - 5, l + 8 + y, 12, 2, '#d4dae4'); }
        else if (i % 4 === 2) { box(c, x - 4, l, 10, 8, '#a89e88'); box(c, x - 4, l, 10, 2, '#e2d8be'); box(c, x - 2, l + 4, 2, 2, '#14101a'); box(c, x + 2, l + 4, 2, 2, '#14101a'); box(c, x - 2, l + 8, 6, 2, '#a89e88'); }
      }
    }));
  }
  function queenBack(c, b, t) {
    // Faden ans Netzdach
    if (b.thread && !b.dead) {
      c.save();
      c.strokeStyle = 'rgba(230,230,245,0.75)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(snap(b.x - b.facing * 54), 0); c.lineTo(snap(b.x - b.facing * 54), snap(b.y - 70)); c.stroke();
      c.restore();
    }
    // Netzdach über der Arena: senkt sich mit ihrem Auftritt herab und zerreißt mit ihrem Tod
    const roof = queenRoof || bakeQueenRoof(), gone = b.dead ? clamp(b.dieT / 1.2, 0, 1) : 0;
    c.save();
    c.globalAlpha = Math.ceil((1 - gone) * 6) / 6 * 0.8;
    c.drawImage(roof.c, 0, snap(-ROOF_H * (1 - (b.introK ?? 1))), ARENA_W, ROOF_H);
    c.restore();
    // Schatten der Landestelle
    if (b.shadowX !== null && b.shadowX !== undefined) {
      const q = b.act === 'leap' ? Math.min(1, b.lt / 0.85) : 0.3;
      c.save(); c.globalAlpha = 0.3 + 0.35 * q;
      pixEllipse(c, b.shadowX, G + 2, 50 + 40 * q, 7, '#000000');
      c.restore();
      outlineRing(c, b.shadowX, G, 100, '#ff5a3a', b.act === 'leap' ? q : null, blinkOn(t, 6));
    }
  }

  function queenFront(c, b, t) {
    if (b.dead) return;
    const [ex, ey] = QUEEN_EYES[queenFrame(b).replace(/\d$/, '')] || QUEEN_EYES.walk;
    glow(c, L().redAura, b.x + b.facing * ex + shakeOf(b), b.y + ey, 46, 30, 0.35 + 0.15 * Math.sin(t * 7));
    if (b.act === 'stuck') glow(c, L().bountyAura, b.x, b.y, 220, 120, 0.25 + 0.15 * Math.sin(t * 10));
  }

  /* =========================================================
     Moorhydra
     ========================================================= */
  const HYD = { dk: '#1e2e24', md: '#2a4a3a', lt: '#3e6a4e', hi: '#6a9a6a', belly: '#8aa86a', bone: '#d8c8a0' };

  function hydraNeck(c, h, w) {
    const bx = h.bx, by = G + 14;
    const cy = Math.min(h.y - 40, G - 120) - (h.s === 'strike' || h.s === 'stuck' ? 90 : 0);
    const cx = mix(bx, h.x, 0.3);
    bend(c, HYD.md, w, bx, by, cx, cy, h.x, h.y);
    bend(c, HYD.lt, w * 0.45, bx + w * 0.15, by, cx + w * 0.2, cy - w * 0.15, h.x + 4, h.y - 6);
    // Bauchplatten an der Unterseite, Schuppenbänder quer über den Hals (Punkte entlang der Kurve)
    const q2 = (u) => [(1 - u) * (1 - u) * bx + 2 * (1 - u) * u * cx + u * u * h.x, (1 - u) * (1 - u) * by + 2 * (1 - u) * u * cy + u * u * h.y];
    for (let i = 1; i < 12; i++) {
      const u = i / 12, [px, py] = q2(u), [qx, qy] = q2(u + 0.01);
      let nx = -(qy - py), ny = qx - px;
      const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      if (ny < 0) { nx = -nx; ny = -ny; }                 // Normale zur Unterseite
      if (py > G - 4) continue;                          // unter Wasser nichts
      rect(c, HYD.belly, px + nx * w * 0.32 - 3, py + ny * w * 0.32 - 2, 6, 4);
      rect(c, HYD.dk, px + nx * w * 0.32 - 3, py + ny * w * 0.32 + 2, 6, 2);
      if (i % 2) for (const s of [-0.1, 0.12]) rect(c, HYD.dk, px - nx * w * s - 2, py - ny * w * s - 2, 4, 2);
    }
    return Math.atan2(h.y - cy, h.x - cx);
  }

  function hydraHeadArt(c, h, ang, t) {
    const k = h.main ? 1.45 : 1;
    const white = h.flash > 0;
    const C = (col) => (white ? '#ffffff' : col);
    c.save();
    c.translate(h.x, h.y);
    const right = Math.cos(ang) >= 0;
    c.rotate(right ? ang * 0.5 : Math.PI + (ang - Math.PI) * 0.5);
    if (!right) c.scale(1, -1);
    const open = h.s === 'windup' || h.s === 'breathWind' ? 1 : h.s === 'breath' ? 1.3 : h.s === 'strike' ? 0.6 : 0.15;
    c.scale(k, k);
    // Oberkiefer, Unterkiefer, Zähne
    poly(c, C(HYD.md), [-26, -16, 20, -18, 52, -8, 54, 2, 10, 4, -26, 6]);
    poly(c, C(HYD.lt), [-20, -16, 20, -18, 48, -8, 10, -10]);
    c.save(); c.rotate(open * 0.45);
    poly(c, C(HYD.dk), [-24, 6, 10, 6, 46, 8, 44, 16, 0, 18, -24, 14]);
    for (let i = 0; i < 5; i++) poly(c, C('#e8e0c8'), [8 + i * 8, 7, 12 + i * 8, 7, 10 + i * 8, 1]);
    c.restore();
    for (let i = 0; i < 5; i++) poly(c, C('#e8e0c8'), [10 + i * 8, 3, 14 + i * 8, 3, 12 + i * 8, 9]);
    // Kamm und Auge
    for (let i = 0; i < 3; i++) poly(c, C(HYD.dk), [-22 + i * 12, -15, -12 + i * 12, -16, -20 + i * 12, -30 - i * 2]);
    oval(c, C('#140c10'), 14, -9, 6, 4);
    oval(c, C('#e8ff7a'), 15, -9, 3, 2);
    if (h.main) for (let i = 0; i < 4; i++) poly(c, C(HYD.bone), [-18 + i * 10, -18, -10 + i * 10, -18, -14 + i * 10, -38 - (i % 2) * 8]);
    c.restore();
  }

  function hydraBody(c, b, t) {
    c.save();
    c.beginPath(); c.rect(Arena.l - 40, -100, Arena.r - Arena.l + 80, G + 8 + 100); c.clip();
    // Rumpf im Morast
    const sink = b.dead ? b.dieT * 30 : 0;
    oval(c, HYD.dk, 960, G + 26 + sink, 300, 70);
    oval(c, HYD.md, 990, G + 10 + sink, 220, 40);
    for (let i = 0; i < 7; i++) poly(c, HYD.dk, [760 + i * 64, G - 18 + sink, 784 + i * 64, G - 22 + sink, 770 + i * 64, G - 52 + sink - (i % 2) * 10]);
    // Hälse und Köpfe (Hauptkopf zuletzt, er ist vorn)
    for (const h of hydraAll(b)) {
      const sev = !h.alive;
      if (sev && h.s !== 'severed') {
        if (h.main) continue;            // der Hauptkopf ruht in Phase 1 noch im Morast
        // Stumpf
        bend(c, HYD.md, h.main ? 38 : 28, h.bx, G + 14, h.bx, G - 30, h.bx + 6, G - 46);
        oval(c, '#8a1a1a', h.bx + 6, G - 48, h.main ? 16 : 12, 8);
        continue;
      }
      if (h.y > G + 50) continue;
      const ang = hydraNeck(c, h, h.main ? 40 : 30);
      hydraHeadArt(c, h, ang, t);
    }
    // trübes Wasser vor den Hälsen
    rect(c, '#1a2a20', Arena.l - 40, G - 4, Arena.r - Arena.l + 80, 12);
    rect(c, '#2e4a3a', Arena.l - 40, G - 4, Arena.r - Arena.l + 80, 2);
    c.restore();
  }

  /* ---- Moorhydra als Sprites ---- (tools/sprite-generator.js) hinten Hälse und Stümpfe, davor der Rumpf, zuvorderst zubeißende
     Köpfe mit ihrem vorderen Halsstück. Fehlt ein Bogen, gilt die Code-Zeichnung hydraBody. */
  const hydraReady = () => Sprites.has('hydrahead', 'idle') && Sprites.has('hydraneck', 'g0a0') && Sprites.has('hydrabody', 'rest') && Sprites.has('hydrastump', 'cut');
  // Neigung der Schnauze und Öffnung des Kiefers je Bild (rad, wie HY_POSE im Generator) – für Hals, Augen- und Rachenglut
  const HY_FR = { idle: [-0.1, 0.1], idle1: [-0.06, 0.17], blink: [-0.1, 0.1], hiss: [0.14, 0.42], rear: [0.3, 0.72], strike: [-0.5, 0.9], stuck: [-0.56, 0.5], stuck1: [-0.5, 0.62],
    dead: [-0.4, 0.3], gulp: [0.36, 0.06], breath: [-0.1, 0.74], breath1: [-0.06, 0.8] };
  // len = Länge des Halses, step = Abstand der Ringe (Einheiten); k = Größe des Haupts, dip = Biss: das Maul statt des Schädels trifft den Zielpunkt
  const HY_NECK = { len: 370, lenMain: 440, step: 14, sizes: 5, from: -75, turn: 15, n: 17, root: 16 };
  const HY_SIZE = { side: 0.64, main: 0.86, dip: 26, lift: 30 };
  const hyLow = (h) => h.s === 'strike' || h.s === 'stuck';
  function hyFrame(b, h) {
    if (b.dead || h.s === 'severed') return 'dead';
    switch (h.s) {
      case 'windup': return h.t > 0.6 ? 'hiss' : 'rear';
      case 'breathWind': return 'gulp';
      case 'breath': return Math.floor(b.anim * 12) % 2 ? 'breath1' : 'breath';
      case 'strike': return 'strike';
      case 'stuck': return Math.floor(b.anim * 5) % 2 ? 'stuck1' : 'stuck';
      case 'recoil': case 'rise': return 'hiss';
    }
    const q = (h.sway + h.bx * 0.013) % 4.3;
    return q < 0.13 ? 'blink' : q > 2.4 && q < 2.9 ? 'hiss' : Math.sin(h.sway * 1.7) > 0 ? 'idle1' : 'idle';
  }
  /* Sichtbare Haltung eines Kopfs, je Bild einmal: Blickrichtung und Halslänge laufen weich nach, damit der Hals beim Wenden
     umschwingt statt zu springen. x/y = Ankerpunkt des Haupts, rings = Halsringe vom Leib zum Nacken */
  const hyMemo = new WeakMap();
  function hyPose(b, h, t) {
    let v = hyMemo.get(h);
    if (v && v.frame === frameNo) return v;
    const low = hyLow(h), px = g.player.x;
    if (!v) { v = { f: px >= h.bx ? 1 : -1, face: px >= h.bx ? 1 : -1, low: 0, len: 60, t }; hyMemo.set(h, v); }
    const dt = clamp(t - v.t, 0, 0.05);
    if (!b.dead) {
      if (low || h.s === 'windup') v.face = h.tx >= h.bx ? 1 : -1;
      else if (h.s === 'breathWind' || h.s === 'breath') v.face = h.side > 0 ? 1 : -1;
      else if (h.s !== 'severed' && Math.abs(px - h.x) > 24) v.face = px > h.x ? 1 : -1;
    }
    v.f += (v.face - v.f) * Math.min(1, dt * 9);
    if (low && h.s === 'strike') v.f = v.face;
    // Todeskampf: ein Haupt nach dem anderen kippt zur Seite und sinkt in den Morast
    const fall = b.dead ? clamp((b.dieT - (h.main ? 0.6 : Math.abs(h.bx - 700) / 1400)) / 1.1, 0, 1) ** 2 : 0;
    v.low += ((low ? 1 : fall) - v.low) * Math.min(1, dt * (low ? 26 : b.dead ? 12 : 5));
    v.frame = frameNo; v.t = t; v.name = hyFrame(b, h); v.k = h.main ? HY_SIZE.main : HY_SIZE.side;
    v.side = v.f >= 0 ? 1 : -1;
    v.x = h.x - v.side * HY_SIZE.dip * v.low * v.k; v.y = h.y - HY_SIZE.lift * v.low * v.k;
    if (b.dead) { v.x = mix(v.x, h.bx + v.side * (h.main ? 290 : 230), fall); v.y = mix(v.y, G - 26, fall) + Math.max(0, b.dieT - 2) * 40; }
    const A = hyAt(v, -36, -5), B = { x: h.bx, y: G + HY_NECK.root }, dist = Math.hypot(A.x - B.x, A.y - B.y);
    const want = h.s === 'rise' || h.s === 'down' ? Math.min(dist * 1.12, HY_NECK.len) : h.main ? HY_NECK.lenMain : HY_NECK.len;
    v.len += (want - v.len) * Math.min(1, dt * (want < v.len ? 12 : 4));
    v.rings = h.s === 'severed' ? hyStub(v) : hyNeck(v, A, B, h.main ? 1 : 0);
    return v;
  }
  // Punkt am Haupt: (x, y) in Bildpunkten der Form ab Ankerpunkt, x zur Schnauze, y nach oben
  function hyAt(v, x, y, turn = 0) {
    const a = HY_FR[v.name][0] + turn, cs = Math.cos(a), sn = Math.sin(a), k = 2 * v.k;
    return { x: v.x + v.side * k * 0.92 * (x * cs - y * sn), y: v.y - k * (x * sn + y * cs) };
  }
  const hyRing = (F, x, y, dx, dy, g) => {
    let deg = Math.atan2(-dy, dx * F) * 180 / Math.PI;
    if (deg < -135) deg += 360;
    return { x, y, g, a: clamp(Math.round((deg - HY_NECK.from) / HY_NECK.turn), 0, HY_NECK.n - 1) };
  };
  // Kurve fester Länge: aufgerichtet ein S, beim Biss ein Bogen, der über den Rumpf hinwegschlägt
  function hyNeck(v, A, B, size) {
    const N = 32, F = v.f, L = v.low, near = clamp(1 - Math.abs(A.x - B.x) / 280, 0, 1);      // Biss nah am Leib: der Bogen holt nach hinten aus
    const curve = (h) => {
      const x1 = B.x + mix(F * h * 0.85, -F * h * (0.2 + near * 1.6), L), y1 = mix(mix(B.y, A.y, 0.42), B.y - 30 - h * 1.5, L);
      const x2 = A.x - F * mix(34 + h * 1.15, 20 + h * 0.2, L), y2 = A.y + mix(26, -30 - h * (1.4 - near * 0.3), L), out = [];
      let len = 0;
      for (let i = 0; i <= N; i++) {
        const q = i / N, w = 1 - q, k0 = w * w * w, k1 = 3 * w * w * q, k2 = 3 * w * q * q, k3 = q * q * q;
        const x = B.x * k0 + x1 * k1 + x2 * k2 + A.x * k3, y = B.y * k0 + y1 * k1 + y2 * k2 + A.y * k3;
        if (i) len += Math.hypot(x - out[i - 1].x, y - out[i - 1].y);
        out.push({ x, y, s: len });
      }
      return out;
    };
    let lo = 0, hi = 230;
    for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (curve(m)[N].s < v.len) lo = m; else hi = m; }
    const pts = curve(lo), len = pts[N].s, n = Math.ceil(len / HY_NECK.step), out = [];
    for (let i = 0, j = 1; i <= n; i++) {
      const s = Math.max(0, len - (n - i) * HY_NECK.step);
      while (j < N && pts[j].s < s) j++;
      const p = pts[j - 1], q = pts[j], k = (s - p.s) / (q.s - p.s || 1);
      out.push(hyRing(v.side, mix(p.x, q.x, k), mix(p.y, q.y, k), q.x - p.x, q.y - p.y, size + clamp(Math.floor((1 - s / len) * HY_NECK.sizes), 0, HY_NECK.sizes - 1)));
    }
    return out;
  }
  // abgeschlagenes Haupt: nur ein Halsstumpf hängt noch daran
  function hyStub(v) {
    const A = hyAt(v, -36, -5), out = [];
    for (let i = 4; i >= 0; i--) out.push(hyRing(v.side, A.x - v.side * i * 11, A.y + i * i * 2, v.side * 11, -4 * i, 0));
    return out;
  }
  // nachwachsende Knospe: die letzten Sekunden vor dem Auftauchen (nur Phase 2)
  const hyStumpFrame = (b, h) => (b.phase === 0 || h.t > 4 ? 'cut' : h.t > 2.6 ? 'bud0' : h.t > 1.2 ? 'bud1' : 'bud2');
  function hydraSprite(c, b, t) {
    if (!hydraReady()) return false;
    const pal = b.phase > 0 || b.dead ? 'wrath' : 'normal', sink = b.dead ? Math.max(0, b.dieT - 1.7) * 40 : 0;
    const up = b.mode === 'intro' ? (1 - clamp(b.introK * 1.4, 0, 1)) * 130 : 0;
    const rings = (v, from, to) => { for (let i = from; i < to; i++) { const r = v.rings[i]; spr(c, Sprites.get('hydraneck', `g${r.g}a${r.a}`, { flip: v.side < 0, pal }), r.x, r.y, b); } };
    const head = (h, v) => spr(c, Sprites.get('hydrahead', (h.main ? 'm' : '') + v.name, { flip: v.side < 0, white: h.flash > 0 && !(b.dieT > 0.12), pal }), v.x, v.y, b);
    const seen = hydraAll(b).filter((h) => (h.alive || h.s === 'severed') && h.y < G + 90), front = [];
    c.save();
    c.beginPath(); c.rect(Arena.l - 400, -200, Arena.r - Arena.l + 800, G + 2 + 200); c.clip();
    for (const h of hydraAll(b)) {
      if (h.main || h.alive || b.dead) continue;
      const mid = 1 - Math.min(1, Math.abs(h.bx - 960) / 240);      // auf dem Buckel sitzt der Stumpf höher
      spr(c, Sprites.get('hydrastump', hyStumpFrame(b, h), { flip: h.bx > 960, pal }), h.bx, G - 14 - mid * 54 + sink + up, b);
    }
    for (const h of seen.sort((p, q) => q.main - p.main)) {      // der Hauptkopf zuhinterst: sein Hals soll keinen Nebenkopf verdecken
      const v = hyPose(b, h, t), n = v.rings.length;
      if (v.low > 0.4 || h.s === 'severed') { const q = h.s === 'severed' ? 0 : n >> 1; rings(v, 0, q); front.push([h, v, q]); } else { rings(v, 0, n); head(h, v); }
    }
    spr(c, Sprites.get('hydrabody', Math.sin(b.anim * 1.3) > 0 ? 'rest1' : 'rest', { pal }), 960, G + 2 + sink + up, b);
    for (const [h, v, q] of front) { rings(v, q, v.rings.length); head(h, v); }
    c.restore();
    return true;
  }
  // Bildnis: alle drei Häupter; Wappen am Lebensbalken: nur das gekrönte
  const hydraPortrait = () => (hydraReady() ? composePortrait([
    { s: Sprites.get('hydrahead', 'hiss', { flip: true }), x: -62, y: 34 }, { s: Sprites.get('hydrahead', 'hiss'), x: 62, y: 34 }, { s: Sprites.get('hydrahead', 'mrear'), x: -4, y: -12 },
  ], 1) : null);
  const hydraCrest = () => (hydraReady() ? composePortrait([{ s: Sprites.get('hydrahead', 'midle', { flip: true }), x: 0, y: 0 }], 1, [-26, -26, 10, 10]) : null);
  // hinten: das Moor um den Leib ist schwarz und aufgewühlt
  function hydraBack(c, b) {
    if (!hydraReady() || b.mode === 'intro' && b.introK < 0.1) return;
    c.save(); c.globalAlpha *= 0.55;
    pixEllipse(c, 960, G + 2, 390, 13, '#04100c');
    c.restore();
  }
  function hydraFront(c, b, t) {
    const pic = hydraReady();
    if (pic && !b.dead) {      // Schaum an der Wasserlinie des Rumpfs
      for (let i = 0; i < 26; i++) {
        const x = 960 + (i - 12.5) * 27 + Math.sin(t * 0.9 + i * 1.7) * 7, w = 10 + (i * 7 % 5) * 4;
        c.save(); c.globalAlpha *= 0.35 + 0.25 * Math.sin(t * 1.6 + i * 2.3);
        box(c, snap(x), G + (i % 3 ? 2 : 4), w, 2, i % 4 ? '#7fae9a' : '#c4e6d0');
        c.restore();
      }
    }
    for (const h of hydraAll(b)) {
      if (!h.alive || h.y > G + 20) continue;
      const v = pic && !b.dead ? hyPose(b, h, t) : null, wind = h.s === 'breathWind', blow = h.s === 'breath';
      if (v && b.phase > 0 && !wind) { const e = hyAt(v, 4, 8); glow(c, L().fireGlow, e.x, e.y, 40, 30, 0.35 + 0.15 * Math.sin(t * 7 + h.bx)); }
      if (wind || blow) {
        const m = v ? (wind ? hyAt(v, -8, -22) : hyAt(v, 22, -4, -HY_FR[v.name][1] / 2)) : { x: h.x + h.side * 40, y: h.y };
        glow(c, L().venomGlow, m.x, m.y, 200, 130, 0.8);
        if (v && blow) {      // Giftschwall: aus dem Rachen schräg zum Boden, vorn breit und trüb
          const y1 = G - 20, x1 = m.x + h.side * 330;
          for (let i = 0; i < 30; i++) {
            const q = (i / 30 + t * 1.5) % 1, r = 5 + q * 30;
            c.save(); c.globalAlpha *= 0.6 * (1 - q * 0.8);
            pixEllipse(c, mix(m.x, x1, q) + Math.sin(i * 2.4) * 16 * q, mix(m.y, y1, q * q) + Math.sin(t * 18 + i * 2.1) * 12 * q, r, r * 0.7, q < 0.2 ? '#f2ffb8' : q < 0.5 ? '#96e63c' : '#4f9a2c');
            c.restore();
          }
        }
      }
      if (h.s === 'stuck') glow(c, L().bountyAura, h.x, h.y, 140, 90, 0.2 + 0.12 * Math.sin(t * 10));
      // Zielmarke des Bisses
      if (h.s === 'windup') outlineRing(c, h.tx, G, h.main ? 56 : 44, '#c8ff7a', null, blinkOn(t, 10));
    }
  }

  /* =========================================================
     Vharog der Ausgezehrte (Code-Zeichnung, falls vharog.png fehlt)
     ========================================================= */
  const VH = { skin: '#b8a890', skinLt: '#d8ccb4', skinDk: '#7a6a58', shade: '#4a3e34', bone: '#e8dcc8', boneDk: '#a89a80',
    boneSh: '#6a5e50', horn: '#1a1214', eye: '#ffd34a', eyeDim: '#5a5060', mouth: '#1a0a08' };

  // Schild aus verwachsenen Knochen und Schädeln (stehend: Mitte sx/sy; liegend am Boden)
  function vhShield(c, sx, sy, flat) {
    c.save();
    c.translate(sx, sy);
    c.scale(0.76, 0.76);
    if (flat) c.rotate(Math.PI / 2);
    poly(c, VH.boneSh, [-16, -66, 14, -60, 18, 62, -14, 68]);
    poly(c, VH.boneDk, [-12, -62, 14, -58, 16, 58, -10, 64]);
    for (const yy of [-40, -6, 28]) limb(c, VH.bone, 5, [-10, yy, 14, yy + 6]);
    for (const [yy, r] of [[-46, 11], [0, 13], [42, 10]]) {
      oval(c, VH.bone, 4, yy, r, r * 1.1);
      box(c, 0, yy - 3, 3, 4, VH.mouth); box(c, 6, yy - 3, 3, 4, VH.mouth);
      rect(c, VH.boneSh, -2, yy + r * 0.6, 12, 2);
    }
    for (const yy of [-56, 52]) poly(c, VH.bone, [14, yy - 5, 14, yy + 5, 30, yy]);
    c.restore();
  }

  function vharogBody(c, b, t) {
    const a = b.act;
    const low = a === 'charge' || a === 'chargeWind';
    const stun = a === 'stunned' || b.dead;
    const walkPh = Math.sin((b.walkT || 0) * 7);
    const sink = b.dead ? Math.min(60, b.dieT * b.dieT * 12) : 0;
    c.save();
    c.translate(b.x + shakeOf(b), G + sink);
    c.scale(b.facing, 1);
    if (b.dead) c.rotate(Math.min(1.35, b.dieT * 0.9) * -0.9);

    const hipY = low ? -70 : stun ? -62 : -106;
    const sh = low ? [40, -92] : stun ? [28, -114] : a === 'stagger' ? [2, -170] : [18, -170];
    let hd = low ? [82, -84] : stun ? [54, -102] : [sh[0] + 26, sh[1] - 8];
    if (a === 'shriekWind') hd = [sh[0] + 8, sh[1] - 26];
    else if (a === 'shriek') hd = [sh[0] + 32, sh[1] - 16];

    if (stun) vhShield(c, -92, -16, true);
    // Beine: lang und dürr, Knie nach vorn, Ferse hoch
    for (const [ox, s] of [[-10, -1], [10, 1]]) {
      const sw = low ? s * 14 : walkPh * s * 12;
      limb(c, s < 0 ? VH.skinDk : VH.skin, 11, [ox, hipY, ox + 20 + sw * 0.5, hipY * 0.55, ox - 4 + sw, -20, ox + 14 + sw, -3]);
    }
    // hinterer Arm mit Krallen
    let hand = [sh[0] - 18, sh[1] + 84];
    if (a === 'swipeWind') hand = [sh[0] - 14, sh[1] - 74];
    else if (a === 'recover' && b.slam > 0) hand = [sh[0] + 104, -18];
    else if (a === 'clawWind') hand = [sh[0] - 54, sh[1] + 34];
    else if (a === 'claw') hand = [sh[0] + 112, sh[1] + 44];
    else if (low) hand = [sh[0] + 24, -6];
    else if (a === 'shriekWind' || a === 'shriek') hand = [sh[0] - 52, sh[1] - 18];
    const elbow = [mix(sh[0], hand[0], 0.5) - 14, mix(sh[1], hand[1], 0.5) + 6];
    limb(c, VH.skinDk, 9, [sh[0] - 6, sh[1] + 6, elbow[0], elbow[1], hand[0], hand[1]]);
    for (let k = -1; k <= 1; k++) limb(c, VH.bone, 3, [hand[0], hand[1], hand[0] + 16, hand[1] + 6 + k * 8]);

    // Rumpf: gebeugt, eingefallen, Rippen und Wirbelbuckel
    poly(c, VH.skinDk, [-16, hipY + 4, 14, hipY + 4, sh[0] + 18, sh[1] + 14, sh[0] + 4, sh[1] - 10, sh[0] - 16, sh[1] - 4]);
    poly(c, VH.skin, [0, hipY + 2, 14, hipY + 4, sh[0] + 18, sh[1] + 14, sh[0] + 6, sh[1] - 6]);
    for (let i = 1; i <= 4; i++) {
      const q = i / 5;
      const x = mix(4, sh[0] + 6, q), y = mix(hipY, sh[1], q);
      limb(c, VH.shade, 2, [x - 4, y, x + 12, y + 6]);
    }
    for (let i = 0; i < 5; i++) {
      const q = (i + 0.5) / 5;
      oval(c, VH.boneDk, mix(-14, sh[0] - 12, q), mix(hipY, sh[1] - 2, q), 4, 4);
    }
    rect(c, VH.shade, -16, hipY - 2, 32, 8);          // Lendentuch
    // Kopf: Schädelgesicht, kleine schwarze Hörner, gelbe Augen
    c.save();
    c.translate(hd[0], hd[1]);
    poly(c, VH.horn, [-10, -12, -4, -16, -18, -34, -24, -30]);
    poly(c, VH.horn, [2, -16, 8, -14, 4, -36, -2, -32]);
    oval(c, VH.skinDk, 0, -2, 15, 15);
    oval(c, VH.skinLt, 4, -4, 12, 12);
    const open = a === 'shriek' ? 14 : a === 'shriekWind' ? 6 : 3;
    poly(c, VH.skinDk, [-6, 6, 18, 6, 16, 10 + open, -4, 8 + open]);
    rect(c, VH.mouth, 0, 8, 14, open);
    for (let k = 0; k < 3; k++) rect(c, VH.bone, 1 + k * 5, 8, 2, 3);
    box(c, 4, -8, 6, 5, VH.mouth);
    box(c, 6, -7, 3, 3, stun ? VH.eyeDim : VH.eye);
    c.restore();

    // vorderer Arm mit Knochenschild
    if (!stun) {
      const sx = a === 'claw' ? 68 : a === 'clawWind' ? 54 : low ? sh[0] + 44 : sh[0] + 44;
      const sy = low ? -52 : a === 'stagger' ? -116 : -104;
      limb(c, VH.skin, 9, [sh[0] + 8, sh[1] + 8, sx - 8, sy - 6]);
      vhShield(c, sx, sy, false);
    }
    c.restore();
  }

  // Kopfmitte (Welteinheiten) für Kreischwellen
  // Maul in Einheiten, am Sprite-Bogen gemessen
  function vharogMouth(b) {
    if (b.act === 'charge' || b.act === 'chargeWind') return [b.x + b.facing * 72, G - 94];
    return [b.x + b.facing * (b.act === 'shriek' ? 76 : 48), G - (b.act === 'shriek' ? 164 : 192)];
  }
  // Augen und Schildschädel je Pose in Bildpixeln, am Sprite-Bogen gemessen. Beim Ansturm verdeckt der Schild das Gesicht
  const VH_EYE = { walk0: [28.5, -87], walk1: [28.5, -88], walk2: [28.5, -87], walk3: [28.5, -88], clawWind: [23.5, -90], claw: [35.5, -82],
    swipeWind: [25.5, -91], swipe: [35.5, -79], shriekWind: [16, -99.5], shriek: [32.5, -90], stagger: [12, -95] };
  const VH_SKULL = { walk0: [35, -47], walk1: [35, -48], walk2: [35, -47], walk3: [35, -48], clawWind: [32, -48], claw: [35, -42], swipeWind: [34, -47],
    swipe: [32, -41], shriekWind: [30, -47], shriek: [32, -45], chargeWind: [45, -28], charge: [48, -27], stunned: [-29, -15], stagger: [28, -53] };

  function vharogFront(c, b, t) {
    if (b.dead) return;
    // glimmende Augen (Phase 2 rot), sitzen auf dem Sprite-Kopf und zittern mit ihm
    const own = Sprites.has('vharog', 'walk0'), hd = own && VH_EYE[vharogFrame(b)], sk = own && b.phase > 0 && VH_SKULL[vharogFrame(b)];
    if (sk) glow(c, L().redAura, b.x + shakeOf(b) + b.facing * sk[0] * 2, G + sk[1] * 2, 46, 34, 0.35 + 0.2 * Math.sin(t * 6));      // Phase 2: der Schädel im Schild glüht
    if (hd) {
      const p2 = b.phase > 0, ex = b.x + shakeOf(b) + b.facing * hd[0] * 2, ey = G + hd[1] * 2;
      glow(c, p2 ? L().redAura : L().fireGlow, ex, ey, p2 ? 34 : 30, p2 ? 24 : 22, (p2 ? 0.45 : 0.55) + 0.2 * Math.sin(t * (p2 ? 9 : 4)));
    }
    if (b.act === 'chargeWind' || b.act === 'charge') glow(c, L().redAura, b.x, G - 60, 200, 140, 0.4 + 0.2 * Math.sin(t * 20));
    if (b.act === 'stunned') glow(c, L().bountyAura, b.x, G - 90, 220, 200, 0.2 + 0.1 * Math.sin(t * 8));
    // Kreischen: Schallbögen fahren vom Maul nach außen (beidseitig – es trifft rundum)
    if (b.act === 'shriekWind') {
      const [mx, my] = vharogMouth(b);
      glow(c, L().redAura, mx, my, 70, 60, 0.3 + 0.2 * Math.sin(t * 30));
    }
    if (b.act === 'shriek') {
      const [mx, my] = vharogMouth(b);
      const q = clamp(1 - b.at / 0.55, 0, 1);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const k = clamp(q * 1.4 - i * 0.2, 0, 1);
        if (k <= 0 || k >= 1) continue;
        const r = 20 + k * (VHAROG.shriekR - 20);
        c.strokeStyle = `rgba(255,232,160,${Math.ceil((1 - k) * 0.8 * 4) / 4})`;   // Alpha in festen Stufen
        c.lineWidth = 4;
        for (const a0 of [0, Math.PI]) {
          c.beginPath();
          c.ellipse(snap(mx), snap(my + 40), r, r * 0.75, 0, a0 - 0.9, a0 + 0.9);
          c.stroke();
        }
      }
      c.restore();
    }
  }

  /* =========================================================
     Baal
     ========================================================= */
  const BAALC = { skin: '#7a1a14', skinLt: '#a8301e', skinDk: '#4a0a0a', armor: '#1e1418', armorLt: '#3a2c34', gold: '#c89a3a', goldLt: '#ffd34a',
    horn: '#e8dcc8', hornDk: '#a89880', wing: '#3a0a0e', wingLt: '#5a1418', stone: '#2a2026', stoneLt: '#4a3a40' };

  // Kopf mit Hörnern (Ursprung = Kinn)
  function baalHead(c, s, open) {
    c.save(); c.scale(s, s);
    poly(c, BAALC.horn, [-16, -40, -26, -52, -58, -70, -74, -100, -50, -82, -30, -62]);
    poly(c, BAALC.horn, [16, -40, 26, -52, 58, -70, 74, -100, 50, -82, 30, -62]);
    poly(c, BAALC.hornDk, [-26, -52, -58, -70, -50, -76, -30, -60]);
    poly(c, BAALC.skinDk, [-24, -6, 24, -6, 28, -44, 18, -60, -18, -60, -28, -44]);
    poly(c, BAALC.skin, [0, -6, 24, -6, 28, -44, 18, -60, 0, -60]);
    rect(c, BAALC.skinDk, -26, -42, 52, 8);
    rect(c, '#140608', -18, -34, 12, 6); rect(c, '#140608', 6, -34, 12, 6);
    rect(c, '#140608', -12, -18, 24, 6 + open * 8);
    for (let i = 0; i < 4; i++) rect(c, BAALC.horn, -10 + i * 6, -18, 3, 4);
    // Krone aus Gold
    for (let i = 0; i < 5; i++) poly(c, BAALC.gold, [-20 + i * 10, -58, -14 + i * 10, -58, -17 + i * 10, -72 - (i === 2 ? 8 : 0)]);
    c.restore();
  }

  function baalWings(c, s, spread) {
    c.save(); c.scale(s, s);
    for (const d of [-1, 1]) {
      poly(c, BAALC.wing, [d * 20, -150, d * (120 + spread * 60), -230, d * (190 + spread * 80), -170, d * (150 + spread * 60), -120, d * (120 + spread * 40), -60, d * 40, -90]);
      limb(c, BAALC.wingLt, 6, [d * 20, -150, d * (120 + spread * 60), -230, d * (190 + spread * 80), -170]);
      limb(c, BAALC.wingLt, 3, [d * (120 + spread * 60), -230, d * (150 + spread * 60), -120]);
    }
    c.restore();
  }

  function baalThroneArt(c, b, t, broken) {
    const x = 960;
    c.save();
    c.translate(x, G);
    if (broken) {
      // Trümmer des Throns
      poly(c, BAALC.stone, [-170, 0, -60, 0, -80, -150, -130, -230, -160, -120]);
      poly(c, BAALC.stone, [60, 0, 170, 0, 150, -110, 120, -260, 90, -140]);
      rect(c, BAALC.stoneLt, 90, -140, 40, 4);
      c.restore();
      return;
    }
    poly(c, BAALC.stone, [-160, 0, 160, 0, 150, -380, 110, -430, 70, -400, 0, -460, -70, -400, -110, -430, -150, -380]);
    poly(c, BAALC.stoneLt, [20, 0, 160, 0, 150, -380, 110, -430, 70, -400, 20, -440]);
    for (let i = 0; i < 5; i++) oval(c, BAALC.horn, -100 + i * 50, -360, 10, 12);
    rect(c, BAALC.stone, -190, -180, 70, 180); rect(c, BAALC.stone, 120, -180, 70, 180);
    rect(c, BAALC.stoneLt, 120, -180, 70, 8); rect(c, BAALC.stoneLt, -190, -180, 70, 8);
    rect(c, BAALC.gold, -120, -122, 240, 10);
    c.restore();
  }

  function baalSeated(c, b, t) {
    const x = b.x;
    c.save();
    c.translate(x, G);
    baalWings(c, 1, 0.2 + 0.05 * Math.sin(t * 1.5));
    // Beine
    limb(c, BAALC.skinDk, 34, [-50, -126, -70, -60, -66, -6]);
    limb(c, BAALC.skinDk, 34, [50, -126, 70, -60, 66, -6]);
    rect(c, '#140608', -90, -14, 46, 14); rect(c, '#140608', 44, -14, 46, 14);
    rect(c, BAALC.armor, -80, -150, 160, 34);
    // Rumpf
    poly(c, BAALC.skinDk, [-70, -130, 70, -130, 84, -270, 40, -300, -40, -300, -84, -270]);
    poly(c, BAALC.skin, [0, -130, 70, -130, 84, -270, 40, -300, 0, -300]);
    for (let i = 0; i < 3; i++) rect(c, BAALC.skinDk, -40, -170 - i * 30, 80, 4);
    poly(c, BAALC.armor, [-90, -270, 90, -270, 70, -310, -70, -310]);
    rect(c, BAALC.gold, -90, -272, 180, 6);
    // rechter Arm auf der Lehne, linker hebt die Höllenkugel
    limb(c, BAALC.skinDk, 30, [80, -270, 140, -210, 150, -170]);
    oval(c, BAALC.skin, 150, -168, 18, 16);
    const hk = b.hand;
    const hx = mix(-150, -120, hk), hy = mix(-170, -290, hk);
    limb(c, BAALC.skinDk, 30, [-80, -270, mix(-140, -150, hk), mix(-210, -260, hk), hx, hy]);
    oval(c, BAALC.skin, hx, hy, 18, 16);
    c.translate(0, -300);
    baalHead(c, 1.25, 0);
    c.restore();
  }

  function baalWarriorArt(c, b, t) {
    const a = b.act;
    const walkPh = Math.sin((b.walkT || 0) * 6);
    c.save();
    c.translate(b.x + shakeOf(b), b.y);
    c.scale(b.facing, 1);
    if (b.dead) c.rotate(-Math.min(1.2, b.dieT * 0.6));
    baalWings(c, 0.62, a === 'stagger' ? 0.6 : 0);
    // Beine mit Hufen
    limb(c, BAALC.skinDk, 24, [-16, -110, -24 - walkPh * 10, -56, -18 - walkPh * 14, -10]);
    limb(c, BAALC.skinDk, 24, [16, -110, 24 + walkPh * 10, -56, 22 + walkPh * 14, -10]);
    rect(c, '#140608', -32 - walkPh * 14, -12, 26, 12); rect(c, '#140608', 10 + walkPh * 14, -12, 26, 12);
    c.save();
    c.translate(0, -108);
    c.rotate(a === 'stagger' ? -0.25 : a === 'combo' ? 0.12 : a === 'stompWind' ? -0.1 : 0);
    // hinterer Arm
    limb(c, BAALC.skinDk, 18, [-26, -84, -40, -40, -30, -10]);
    // Rumpf
    rect(c, BAALC.armor, -34, -14, 68, 20);
    rect(c, BAALC.gold, -34, -14, 68, 4);
    poly(c, BAALC.skinDk, [-32, -10, 32, -10, 42, -84, 20, -100, -20, -100, -42, -84]);
    poly(c, BAALC.skin, [0, -10, 32, -10, 42, -84, 20, -100, 0, -100]);
    rect(c, BAALC.skinDk, -20, -50, 40, 3); rect(c, BAALC.skinDk, -20, -66, 40, 3);
    poly(c, BAALC.armor, [-48, -84, 48, -84, 36, -106, -36, -106]);
    rect(c, BAALC.gold, -48, -86, 96, 4);
    // Kopf
    c.save(); c.translate(6, -102); baalHead(c, 0.75, a === 'stompWind' || a === 'rowWind' ? 1 : 0); c.restore();
    // Schwertarm
    let ang = 0.3;                               // Schwertwinkel (0 = waagerecht nach vorn)
    if (a === 'comboWind') ang = -2.0 + (b.combo % 2) * 0.4;
    else if (a === 'combo') ang = 0.9;
    else if (a === 'rowWind') ang = -1.4;
    else if (a === 'stagger') ang = 1.6;
    const sx = 30 + Math.cos(ang) * 30, sy = -70 + Math.sin(ang) * 30;
    limb(c, BAALC.skin, 18, [28, -80, sx, sy]);
    c.save(); c.translate(sx, sy); c.rotate(ang);
    rect(c, BAALC.gold, -4, -10, 8, 20);
    poly(c, '#2a1418', [4, -6, 120, -3, 132, 0, 120, 3, 4, 6]);
    poly(c, '#ff5a1e', [10, -3, 118, -1, 126, 0, 118, 1, 10, 3]);
    c.restore();
    c.restore();
    c.restore();
  }

  // armsOnly: Rumpf und Fäuste kommen als Sprites (baalUnder/baalOver), hier nur die Arme
  function baalColossusArt(c, b, t, armsOnly) {
    const off = b.slump * (BAAL.heartLo - BAAL.heartHi) + (1 - (b.rise === undefined ? 1 : b.rise)) * 200 + (b.dead ? b.dieT * b.dieT * 26 : 0);
    c.save();
    c.beginPath(); c.rect(Arena.l - 40, -100, Arena.r - Arena.l + 80, G + 8 + 100); c.clip();
    c.translate(960 + shakeOf(b), G + off);
    if (!armsOnly) {
      baalWings(c, 1.8, 0.4 + 0.08 * Math.sin(t * 1.2));
      // Rumpf (der Unterleib steckt im Boden)
      poly(c, BAALC.skinDk, [-200, 40, 200, 40, 230, -260, 150, -340, -150, -340, -230, -260]);
      poly(c, BAALC.skin, [0, 40, 200, 40, 230, -260, 150, -340, 0, -340]);
      for (let i = 0; i < 4; i++) rect(c, BAALC.skinDk, -110, -60 - i * 42, 220, 6);
      // Brustkorb mit offenem Herzen
      poly(c, BAALC.armor, [-150, -300, 150, -300, 120, -360, -120, -360]);
      rect(c, BAALC.gold, -150, -302, 300, 8);
      oval(c, '#2a0608', 0, -248, 46, 40);
      for (let i = -2; i <= 2; i++) limb(c, BAALC.horn, 6, [i * 18, -290, i * 22, -248, i * 18, -206]);
      // Kopf
      c.save(); c.translate(0, -352); baalHead(c, 2.6, b.act === 'orbWind' ? 1 : 0.3); c.restore();
    }
    // Arme zu den Fäusten
    for (const f of b.fists) {
      const sx = f.side * 210, sy = -300;
      let fx = f.side * 280, fy = -150;
      if (f.s === 'raise') { fx = f.x - 960; fy = -330 - off * 0; }
      else if (f.s === 'stuck') { fx = f.x - 960; fy = -36 - off; }
      const ex = (sx + fx) / 2 + f.side * 60, ey = Math.min(sy, fy) - 20 + (f.s === 'stuck' ? 60 : 0);
      limb(c, BAALC.skinDk, 64, [sx, sy, ex, ey]);
      limb(c, BAALC.skin, 56, [ex, ey, fx, fy]);
      if (armsOnly) continue;
      oval(c, BAALC.skin, fx, fy, 50, 42);
      oval(c, BAALC.skinLt, fx + 14, fy - 16, 22, 12);
      for (let i = 0; i < 4; i++) rect(c, BAALC.skinDk, fx - 34 + i * 18, fy + 14, 4, 18);
      rect(c, BAALC.gold, fx - 40, fy - 44, 80, 8);
    }
    c.restore();
  }

  function baalBody(c, b, t) {
    if (b.form === 'throne') {
      // Thron etwas kleiner, damit die Anzeigen oben frei bleiben (BAAL.seat)
      c.save(); c.translate(960, G); c.scale(BAAL.seat, BAAL.seat); c.translate(-960, -G);
      baalThroneArt(c, b, t, false); baalSeated(c, b, t);
      c.restore();
      return;
    }
    if (b.form === 'colossus' && baalSprites()) { baalColossusArt(c, b, t, true); return; }
    baalThroneArt(c, b, t, true);
    if (b.form === 'warrior') baalWarriorArt(c, b, t);
    else baalColossusArt(c, b, t);
  }

  function baalFront(c, b, t) {
    if (b.dead && b.dieT > 3.2) return;
    if (b.form === 'throne') {
      // Augen und Orb-Hand nach dem Sprite (baalSitting: Kopf bei −128 px, Maßstab 1,06; Orb über der Hand bei [−51, −135] px)
      const x = b.x + shakeOf(b), ey = G - 289;
      glow(c, L().fireGlow, x - 14, ey, 40, 26, 0.9); glow(c, L().fireGlow, x + 14, ey, 40, 26, 0.9);
      if (b.hand > 0.3) glow(c, L().fireGlow, x - 102, G - 270, 120, 120, b.hand);
    } else if (b.form === 'warrior') {
      if (b.act === 'stagger') glow(c, L().bountyAura, b.x, G - 110, 220, 260, 0.25 + 0.12 * Math.sin(t * 9));
      if (b.act === 'combo') H.drawTrail(c, b.x + b.facing * 20, G - 170, b.facing > 0 ? -1.2 : Math.PI - 0.8, b.facing > 0 ? 0.8 : Math.PI + 1.2, 0.9, '255,110,40', 110);
      glow(c, L().fireGlow, b.x + b.facing * 80, G - 150, 160, 60, 0.6 + 0.2 * Math.sin(t * 20));
    } else {
      const hy = baalHeartY(b) + (b.dead ? b.dieT * b.dieT * 26 : 0);
      const beat = 0.7 + 0.3 * Math.abs(Math.sin(t * (b.act === 'stunned' ? 9 : 4)));
      glow(c, L().redAura, 960, hy, 150 * beat, 140 * beat, 0.9);
      pixEllipse(c, 960, hy, 22 * beat, 24 * beat, '#ff3a2a');
      pixEllipse(c, 956, hy - 4, 10 * beat, 10 * beat, '#ffb35a');
      // Schatten der erhobenen Faust
      for (const f of b.fists) {
        if (f.s !== 'raise') continue;
        c.save(); c.globalAlpha = 0.45; pixEllipse(c, f.x, G + 2, 70, 8, '#000000'); c.restore();
        outlineRing(c, f.x, G, 84, '#ff5a3a', null, blinkOn(t, 8));
      }
      for (const f of b.fists) if (f.s === 'stuck') glow(c, L().bountyAura, f.x, G - 30, 160, 80, 0.2 + 0.1 * Math.sin(t * 8));
    }
  }

  /* =========================================================
     Azhul, der Gruftkönig (Krähenfriedhof, v0.7.3)
     ========================================================= */
  const AZ = { armor: '#3a4448', armorLt: '#5a666a', armorDk: '#20282c', cloth: '#22302e', clothLt: '#34463e',
    bone: '#d8d4c4', boneDk: '#9a9488', soul: '#8affd8', soulLt: '#e0fff8', blade: '#b8c8cc', bladeDk: '#6a7a80',
    stone: '#2a3036', stoneLt: '#4a5258', stoneDk: '#161a1e', rust: '#5a3a2a', skin: '#8e917c', skinDk: '#5e6352', blood: '#8a1a1a' };
  // Hand und Krallenwinkel je Haltung (lokal, Blick nach rechts) – die Arme reichen bis unter die Knie
  const AZ_POSE = {
    walk: [34, -44, 1.35], recover: [24, -40, 1.5], comboWind: [-6, -170, -1.9], combo: [86, -88, 0.3],
    thrustWind: [44, -4, 1.45], leapWind: [-28, -64, 2.7], leap: [62, -160, -0.55], scytheWind: [-46, -32, 2.9], scythe: [104, -24, 0.05],
  };

  function azhulBody(c, b, t) {
    const s = b.seq;
    if (s && s.stage === 'down') return;    // der Körper liegt verlassen – nur die Seele zählt
    const fall = s && s.stage === 'tear' ? 1 - s.t / AZHUL.tearT : 0;
    const rise = s && s.stage === 'rise' ? clamp(s.t / AZHUL.riseT, 0, 1) : 0;
    const sink = b.dead ? Math.min(70, b.dieT * b.dieT * 14) : fall * 30 + rise * 150;
    c.save();
    if (rise > 0) { c.beginPath(); c.rect(b.x - 200, G - 400, 400, 400); c.clip(); }
    c.translate(b.x + shakeOf(b), G + (b.y || 0) + sink);
    c.scale(b.facing * 4 / 3, 4 / 3);                      // gezeichnet für 150 Einheiten Höhe, dargestellt mit 200
    if (b.dead) c.rotate(Math.min(1.2, b.dieT * 0.8) * -0.8);
    else if (fall > 0) c.rotate(-0.4 * fall);
    const a = b.seqStun ? 'recover' : b.act;
    const crouch = a === 'leapWind' || a === 'scytheWind' ? 12 : 0;
    const walk = a === 'walk' ? Math.sin((b.walkT || 0) * 6) : 0;
    const hip = -78 + crouch;
    // Leichentuch hinten, dürre Beine
    poly(c, AZ.cloth, [-24, -130 + crouch, -6, -128 + crouch, -10, hip + 20, -30, -20, -44, -16, -40, -70]);
    for (const [ox, sgn, col] of [[-6, -1, AZ.skinDk], [6, 1, AZ.skin]]) {
      const sw = walk * sgn * 10;
      limb(c, col, 8, [ox, hip, ox + 8 + sw * 0.5, hip * 0.5 + crouch * 0.5, ox + sw, -6]);
      rect(c, AZ.bone, ox + sw - 4, -6, 14, 5);
    }
    // hinterer Arm, lang und dürr
    limb(c, AZ.skinDk, 7, [-12, -128 + crouch, -22, -90 + crouch, -10, -50 + crouch]);
    // Rumpf: ausgezehrt, die Brust aufgerissen – Rippen vor dem Seelenlicht
    poly(c, AZ.skinDk, [-8, hip, 8, hip, 22, -132 + crouch, -18, -132 + crouch]);
    poly(c, AZ.skin, [0, hip, 8, hip, 22, -132 + crouch, 2, -132 + crouch]);
    oval(c, '#0a1e1a', 6, -112 + crouch, 9, 14);
    oval(c, AZ.soul, 6, -112 + crouch, 4, 5);
    for (let k = 0; k < 4; k++) rect(c, AZ.bone, -4, -124 + crouch + k * 7, 20, 2);
    poly(c, AZ.cloth, [-10, hip, 10, hip, 8, hip + 26, -2, hip + 18, -8, hip + 24]);
    // Rest der Königsrüstung auf der Schulter
    oval(c, AZ.armorLt, 20, -130 + crouch, 14, 8);
    // Kopf: Totenschädel unter einer zerbrochenen Krone
    c.save(); c.translate(8, -148 + crouch);
    oval(c, AZ.boneDk, 0, 0, 15, 16);
    oval(c, AZ.bone, 3, -2, 12, 13);
    rect(c, AZ.boneDk, -6, 8, 18, 8);
    for (let k = 0; k < 4; k++) rect(c, '#0a0c0e', -4 + k * 4, 10, 2, 5);
    oval(c, '#0a0c0e', -1, -2, 4, 5); oval(c, '#0a0c0e', 8, -2, 4, 5);
    const eye = b.dead ? '#2a4a44' : AZ.soul;
    rect(c, eye, -2, -3, 3, 3); rect(c, eye, 7, -3, 3, 3);
    rect(c, AZ.rust, -14, -18, 30, 5);
    for (const kx of [-12, -4, 4, 12]) poly(c, AZ.rust, [kx - 3, -18, kx + 3, -18, kx, -28 - (kx === 4 ? 0 : 4)]);
    c.restore();
    // vorderer Arm mit den Klauen
    const P = AZ_POSE[a] || AZ_POSE.walk;
    const sh = [16, -124 + crouch], hand = [P[0], P[1] + crouch], ang = P[2];
    const el = [mix(sh[0], hand[0], 0.5) - 8, mix(sh[1], hand[1], 0.5) + 6];
    limb(c, AZ.skin, 7, [sh[0], sh[1], el[0], el[1], hand[0], hand[1]]);
    rect(c, AZ.armorDk, mix(el[0], hand[0], 0.7) - 5, mix(el[1], hand[1], 0.7) - 4, 10, 8);
    for (const da of [-0.5, -0.17, 0.17, 0.5]) {
      const a1 = ang + da, x1 = hand[0] + Math.cos(a1) * 14, y1 = hand[1] + Math.sin(a1) * 14;
      limb(c, AZ.bone, 3, [hand[0], hand[1], x1, y1, x1 + Math.cos(a1 + 0.5) * 12, y1 + Math.sin(a1 + 0.5) * 12]);
      oval(c, AZ.blood, x1 + Math.cos(a1 + 0.5) * 12, y1 + Math.sin(a1 + 0.5) * 12, 2, 2);
    }
    oval(c, AZ.skin, hand[0], hand[1], 6, 6);
    c.restore();
  }

  // Sarkophage hinten in der Arena (immer da). Aus jedem offenen Sarg läuft ein Seelenfaden zu seiner Brust – der Anker.
  // Ein zugetretener Deckel rüttelt, bevor er wieder aufspringt; erwacht drückt ihn eine Geisterhand von innen auf (cf.push).
  function azhulBack(c, b, t) {
    const s = b.seq, fight = b.mode === 'fight' && !b.dead && !s, pic = H.crypt();      // Steinsärge: gebacken in js/backdrops.js
    for (const cf of b.coffins) {
      const x = cf.x, X = snap(x), W = AZHUL.coffinW, CH = AZHUL.coffinH;
      if (cf.glow) glow(c, L().spiritGlow, x, G - CH / 2, 200, 200, 0.6 + 0.3 * Math.sin(t * 9));
      if (cf.open) c.drawImage(pic.lean.c, X + 24, G - 98, 76, 104);      // der Deckel lehnt daneben
      c.drawImage(pic.body.c, X - 56, G - 118, 112, 124);
      if (cf.open) {
        if (fight) {                                  // Seelenlicht im offenen Sarg: er hält den Anker
          c.save(); c.globalAlpha *= blinkOn(t, 3) ? 1 : 0.7; c.drawImage(pic.soul.c, X - 56, G - 118, 112, 124); c.restore();
          glow(c, L().spiritGlow, x, G - CH, 130, 80, 0.4 + 0.12 * Math.sin(t * 4 + x));
        }
      } else {
        const push = cf.push > 0, rattle = fight && (push || cf.shut <= AZHUL.rattle);
        // Rütteln: der Deckel hebt sich ruckweise, Seelenlicht dringt durch den Spalt
        const lift = rattle ? (push ? 10 : 4) + (blinkOn(t, 14) ? 2 : 0) : 0, jx = rattle ? (blinkOn(t, 18) ? 2 : -2) : 0;
        if (rattle) {
          if (!push) glow(c, L().spiritGlow, x, G - CH, 150, 70, blinkOn(t, 10) ? 0.7 : 0.35);
          rect(c, blinkOn(t, 10) ? AZ.soulLt : AZ.soul, X - W / 2 + 4, G - CH - lift + 8, W - 8, lift + 6);
        }
        c.drawImage(pic.lid.c, X - 56 + jx, G - CH - 32 - lift, 112, 64);
        // Geisterfinger krallen sich von innen über den Deckelrand
        if (push) for (const dx of [-30, -20, 18, 28]) limb(c, '#c8fff0', 4, [x + dx, G - CH + 12 - lift, x + dx + (dx < 0 ? -3 : 3), G - CH + 2 - lift, x + dx + (dx < 0 ? 1 : -1), G - CH - 5 - lift]);
      }
    }
    if (!fight) return;
    // Seelenfäden: gestrichelt von jedem offenen Sarg zur aufgerissenen Brust; je weniger Särge offen, desto heller
    const open = b.coffins.filter((cf) => cf.open);
    const cx = b.x + b.facing * 12, cy = G + (b.y || 0) - 154;
    c.save(); c.globalAlpha *= open.length === 1 ? 0.95 : 0.65;
    for (const cf of open) {
      const x0 = cf.x, y0 = G - AZHUL.coffinH + 4, n = Math.max(2, Math.floor(Math.hypot(cx - x0, cy - y0) / 16));
      const off = (t * 1.5) % 1;                      // die Striche wandern zum Leib
      for (let i = -2; i < n; i += 2) {
        const q0 = clamp((i + off * 2) / n, 0, 1), q1 = clamp((i + 1 + off * 2) / n, 0, 1);
        if (q1 > q0) limb(c, open.length === 1 && blinkOn(t, 8) ? AZ.soulLt : AZ.soul, 3, [mix(x0, cx, q0), mix(y0, cy, q0), mix(x0, cx, q1), mix(y0, cy, q1)]);
      }
    }
    c.restore();
    // Sprung (auch Deckelsprung): Warnring am Landepunkt, Schatten am Boden
    if (b.act === 'leap' || b.act === 'leapWind') {
      outlineRing(c, b.leapX, G, AZHUL.landR, blinkOn(t, 12) ? AZ.soulLt : '#4ac0b0', b.act === 'leap' ? clamp(1 - b.at / AZHUL.leapT, 0, 1) : 0, blinkOn(t, 12));
      if (b.y) { c.save(); c.globalAlpha *= 0.4 * clamp(1 + b.y / 400, 0.3, 1); pixEllipse(c, b.x, G + 2, 50, 8, '#000000'); c.restore(); }
    }
  }

  // die Seele: losgerissen ein glimmender Schädel mit Schweif (Bogen aus der Brust), danach ein liegender Schemen
  function azhulFront(c, b, t) {
    const s = b.seq;
    if (!s || b.dead) { azhulEyes(c, b, t); return; }
    const soul = Sprites.has('azhulsoul', 'fly0');
    if (s.stage === 'tear' && soul) {
      glow(c, L().spiritGlow, s.x, s.y, 140, 140, 0.9);
      spr(c, Sprites.get('azhulsoul', 'fly' + (Math.floor(t * 10) % 2), { flip: s.to < s.x0, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' }), s.x, s.y, null);
    } else if (s.stage === 'down' && soul) {
      glow(c, L().spiritGlow, s.x, G - 20, 160, 70, 0.5 + 0.2 * Math.sin(t * 6));
      spr(c, Sprites.get('azhulsoul', 'down', { flip: s.x > (Arena.l + Arena.r) / 2, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' }), s.x, G, null);
    } else if (s.stage === 'tear') {
      glow(c, L().spiritGlow, s.x, s.y, 120, 120, 0.9);
      oval(c, AZ.soul, s.x, s.y, 12, 13);
      oval(c, AZ.soulLt, s.x + 2, s.y - 2, 8, 8);
      rect(c, '#0a3a34', s.x - 5, s.y - 2, 3, 4); rect(c, '#0a3a34', s.x + 3, s.y - 2, 3, 4);
    } else if (s.stage === 'down') {
      glow(c, L().spiritGlow, s.x, G - 20, 140, 60, 0.5 + 0.2 * Math.sin(t * 6));
      c.save(); c.globalAlpha = 0.85;
      oval(c, AZ.soul, s.x, G - 12, 34, 11);
      oval(c, AZ.soulLt, s.x + 18, G - 18, 11, 10);
      rect(c, '#0a3a34', s.x + 14, G - 20, 3, 3); rect(c, '#0a3a34', s.x + 21, G - 20, 3, 3);
      c.restore();
    } else azhulEyes(c, b, t);
  }

  /* =========================================================
     Der Rattenkönig (Pestdorf, v0.7.3)
     ========================================================= */
  const RK = { fur: ['#4a3e32', '#5a4a3a', '#3a3028', '#6a5a46'], belly: '#7a6a50', tail: '#b87a72', eye: '#c8ff4a',
    bone: '#d8d0b0', boneDk: '#9a9070', mask: '#c8b890', maskDk: '#8a7a5a', dark: '#1a1410' };
  const ratDot = (c, x, y, s, col, face, t, i) => {
    oval(c, col, x, y, 7 * s, 4.5 * s);
    oval(c, col, x + face * 6 * s, y - 1 * s, 3.5 * s, 3 * s);
    limb(c, RK.tail, Math.max(1, 1.5 * s), [x - face * 6 * s, y, x - face * 12 * s, y + Math.sin(t * 9 + i) * 3 * s]);
    rect(c, RK.eye, x + face * 7 * s, y - 2 * s, 1.5, 1.5);
  };

  function ratKingBody(c, b, t) {
    const sink = b.dead ? Math.min(60, b.dieT * b.dieT * 12) : 0;
    b.kings.forEach((k, ki) => {
      const W = RATKING.w * k.k, H = RATKING.h * k.k;
      c.save();
      c.translate(k.x + shakeOf(b), G + sink);
      c.scale(k.facing, 1);
      if (k.act === 'roll') c.rotate(((k.x * 0.03) % (Math.PI * 2)) * k.rollDir);
      const breathe = 1 + 0.03 * Math.sin(t * 3 + ki);
      const lean = k.act === 'bite' ? 10 : k.act === 'biteWind' ? -6 : 0;
      // der Knoten: dunkler Hügel, darauf Dutzende Ratten
      oval(c, RK.dark, lean * 0.5, -H * 0.45, W * 0.55 * breathe, H * 0.5);
      for (let i = 0; i < 46; i++) {
        const u = ((i * 37) % 100) / 100, v = ((i * 61) % 100) / 100;
        const ax = (u - 0.5) * W * 0.95, ay = -H * (0.08 + v * 0.8);
        const inside = (ax * ax) / (W * W * 0.3) + ((ay + H * 0.45) ** 2) / (H * H * 0.26) < 1;
        if (!inside) continue;
        const wig = Math.sin(t * 7 + i * 1.7) * 2;
        ratDot(c, ax + lean * (1 - v) * 0.5 + wig, ay, 1.1 * k.k + 0.3, RK.fur[i % 4], i % 3 ? 1 : -1, t, i);
      }
      // verwachsene Schwänze unten
      for (let i = 0; i < 7; i++) limb(c, RK.tail, 2, [(i - 3) * W * 0.12, -4, (i - 3) * W * 0.16 + Math.sin(t * 4 + i) * 6, 4]);
      // Pestdoktormaske als Gesicht, darüber eine Krone aus Knochen
      c.save(); c.translate(W * 0.18 + lean, -H * 0.62);
      oval(c, RK.maskDk, 0, 0, 16 * k.k + 4, 15 * k.k + 4);
      oval(c, RK.mask, 2, -2, 13 * k.k + 3, 12 * k.k + 3);
      poly(c, RK.maskDk, [10, -4, 44 * k.k + 6, 8, 10, 12]);
      poly(c, RK.mask, [10, -3, 40 * k.k + 6, 7, 10, 6]);
      const eye = b.dead ? '#3a4a1a' : RK.eye;
      oval(c, '#0a0806', -2, -4, 5, 5); oval(c, eye, -2, -4, 2.5, 2.5);
      oval(c, '#0a0806', 8, -4, 4, 4); oval(c, eye, 8, -4, 2, 2);
      c.restore();
      c.save(); c.translate(lean * 0.6, -H * 0.94);
      rect(c, RK.boneDk, -22 * k.k, 0, 44 * k.k, 6);
      for (let i = 0; i < 5; i++) {
        const x = (-18 + i * 9) * k.k;
        poly(c, RK.bone, [x - 3, 0, x + 3, 0, x, -12 - (i % 2) * 6]);
      }
      c.restore();
      c.restore();
    });
  }

  // vor dem König: das Glimmen der Maske (der Rattenteppich ist eine Gefahr, js/render.js) – und ein fahler, pulsierender
  // Schein am Leib, solange er offen ist (ratKingOpen: ein Stück Mantel fehlt und er ruft nicht) – nur dann ist er
  // verwundbar (die Größe allein sagt es in Phase 2 nicht; das Sprite pulsiert dazu hell, ratKingSprite)
  function ratKingFront(c, b, t) {
    if (b.dead) return;
    ratKingEyes(c, b, t);
    for (const k of b.kings) {
      if (!ratKingOpen(k) || k.act === 'roll') continue;
      glow(c, L().glareGlow, k.x + shakeOf(b), G - RATKING.h * k.k * 0.45, RATKING.w * k.k * 1.6, RATKING.h * k.k * 1.3, 0.17 + 0.13 * Math.sin(t * 9));
    }
  }

  /* ---- Azhul und der Rattenkönig als Sprites (azhul.png, azhulsoul.png, ratking.png, ratkingrat.png) ----
     Fußpunkt = Boden; Phase 2 nimmt die Wut-Fassung (…-wrath.png). Fehlt ein Bogen, gilt die Code-Zeichnung. */
  const azhulReady = () => Sprites.has('azhul', 'walk0');
  // Augen je Bild in Bildpixeln, am Sprite-Bogen gemessen
  const AZ_EYE = { walk0: [20, -100], walk1: [20, -101], walk2: [20, -100], walk3: [20, -101], comboWind: [11, -102], combo: [28, -92],
    thrustWind: [24, -78], leapWind: [20, -81], leap: [19, -101], scytheWind: [8, -97], scythe: [31, -82], recover: [9, -94], rise: [14, -101] };
  function azhulFrame(b) {
    if (b.dead) return 'dead';
    const s = b.seq;
    if (s && (s.stage === 'tear' || s.stage === 'down')) return 'collapse';
    if (s && s.stage === 'rise') return 'rise';
    if (b.seqStun) return 'recover';
    switch (b.act) {
      case 'comboWind': case 'combo': case 'thrustWind': case 'leapWind': case 'leap': case 'scytheWind': case 'scythe': return b.act;
    }
    return b.vx ? 'walk' + (Math.floor((b.walkT || 0) * 6) % 4) : 'walk0';
  }
  const azhulRise = (b) => (b.seq && b.seq.stage === 'rise' ? clamp(b.seq.t / AZHUL.riseT, 0, 1) : 0);
  function azhulSprite(c, b, t) {
    if (!azhulReady()) return false;
    const s = b.seq;
    const o = { flip: b.facing < 0, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' };
    if (!b.dead && s && s.stage === 'down') {      // der verlassene Leib zerfällt in der ersten Sekunde – nur die Seele zählt (front)
      const a = clamp(1 - (AZHUL.downT - s.t) / 1.0, 0, 1);
      if (a > 0) H.drawSpriteDissolve(c, Sprites.get('azhul', 'collapse', { ...o, white: false }), b.x, G, a);
      return true;
    }
    const sink = b.dead ? Math.min(40, b.dieT * b.dieT * 10) : azhulRise(b) * AZHUL.riseSink;
    clipGround(c, () => spr(c, Sprites.get('azhul', azhulFrame(b), o), b.x + shakeOf(b), G + (b.y || 0) + sink, b));
    return true;
  }
  // glimmende Augenhöhlen unter der Krone (in Phase 2 heller)
  function azhulEyes(c, b, t) {
    if (!azhulReady() || b.dead) return;
    const h = AZ_EYE[azhulFrame(b)];
    if (!h || azhulRise(b) > 0.5) return;
    const x = b.x + shakeOf(b) + b.facing * h[0] * 2, y = G + (b.y || 0) + h[1] * 2 + azhulRise(b) * AZHUL.riseSink;
    glow(c, L().spiritGlow, x, y, b.phase > 0 ? 70 : 50, b.phase > 0 ? 50 : 36, 0.55 + 0.25 * Math.sin(t * (b.phase > 0 ? 11 : 5)));
  }
  const azhulPortrait = () => (azhulReady() ? composePortrait([{ s: Sprites.get('azhul', 'walk0', { flip: true }), x: 0, y: 0 }], 0.75) : null);
  // Wappen am Lebensbalken: nur das gekrönte Haupt
  const azhulCrest = () => (azhulReady() ? composePortrait([{ s: Sprites.get('azhul', 'walk0', { flip: true }), x: 0, y: 0 }], 1, [-39, -125, -3, -89]) : null);

  const ratKingReady = () => Sprites.has('ratking', 'walk0');
  const rkSize = (k) => (k >= 0.95 ? '' : k >= 0.8 ? 'M' : 'S');      // feste Größen statt Skalierung (Pixelraster)
  function ratKingFrame(b, k) {
    const sz = rkSize(k.k);
    if (b.dead) return 'dead' + sz;
    switch (k.act) {
      case 'roll': return 'roll' + (((Math.floor((k.x * k.rollDir * 0.03) / (Math.PI / 2)) % 4) + 4) % 4) + sz;
      case 'biteWind': case 'bite': case 'carpetWind': case 'rollWind': case 'recover': return k.act + sz;
      case 'callWind': return 'carpetWind' + sz;      // Ruf: dieselbe aufgebäumte Haltung
    }
    return 'walk' + (Math.floor(k.vx ? k.walkT * 6 : (b.anim || 0) * 3.5) % 4) + sz;      // auch im Stand wimmelt der Berg
  }
  function ratKingSprite(c, b, t) {
    if (!ratKingReady()) return false;
    const pal = b.phase > 0 ? 'wrath' : 'normal', sink = b.dead ? Math.min(40, b.dieT * b.dieT * 10) : 0;
    clipGround(c, () => {
      for (const k of b.kings) {
        const frame = ratKingFrame(b, k);
        spr(c, Sprites.get('ratking', frame, { flip: k.facing < 0, white: b.flash > 0, pal }), k.x + shakeOf(b), G + sink, b);
        // offen (ein Stück Mantel fehlt, kein Ruf): der Leib pulsiert hell – nur dann ist er verwundbar
        if (!b.dead && ratKingOpen(k) && !(b.flash > 0)) {
          c.save();
          c.globalAlpha *= 0.04 + 0.085 * (1 + Math.sin(t * 9));
          spr(c, Sprites.get('ratking', frame, { flip: k.facing < 0, white: true, pal }), k.x + shakeOf(b), G + sink, b);
          c.restore();
        }
      }
    });
    return true;
  }
  // grüner Schein hinter dem Glas der Pestmaske und im Schwanzknoten am Bauch: je Haltung [Auge x, y, Knoten x, y] in
  // Bildpixeln der vollen Größe, am Sprite-Bogen gemessen (M und S liegen im selben Verhältnis)
  const RK_SPOT = { walk: [23.5, -68, 6, -31], biteWind: [13.5, -73.5, 3, -32], bite: [42.5, -58.5, 10, -30], carpetWind: [13.5, -80.5, 6, -35], callWind: [13.5, -80.5, 6, -35],
    rollWind: [35.5, -50.5, 8, -25], recover: [19.5, -58.5, 4, -29] };
  function ratKingEyes(c, b, t) {
    if (!ratKingReady()) return;
    for (const k of b.kings) {
      if (k.act === 'roll') continue;
      const [ex, ey, nx, ny] = RK_SPOT[k.act] || RK_SPOT.walk, px = 2 * k.k, x0 = k.x + shakeOf(b), hot = b.phase > 0 ? 0.6 : 0.4;
      glow(c, L().venomGlow, x0 + k.facing * ex * px, G + ey * px, 60 * k.k, 40 * k.k, hot + 0.2 * Math.sin(t * 6 + k.x * 0.01));
      glow(c, L().venomGlow, x0 + k.facing * nx * px, G + ny * px, 84 * k.k, 66 * k.k, hot - 0.1 + (ratKingOpen(k) ? 0.25 : 0.1) * Math.sin(t * (ratKingOpen(k) ? 9 : 3)));
    }
  }
  const ratKingPortrait = () => (ratKingReady() ? composePortrait([{ s: Sprites.get('ratking', 'walk0', { flip: true }), x: 0, y: 0 }], 1) : null);
  // Wappen am Lebensbalken: nur das gekrönte Haupt
  const ratKingCrest = () => (ratKingReady() ? composePortrait([{ s: Sprites.get('ratking', 'walk0', { flip: true }), x: 0, y: 0 }], 1, [-49, -95, -9, -55]) : null);

  /* =========================================================
     Draugmar, der Ertrunkene Kapitän (Wrackküste, v0.7.5, neu geformt v0.10.20)
     Sprites: draugmar.png (Wut: draugmar-wrath.png), draugmaranchor.png (Anker, Kettenglied, Kanonenkugel)
     ========================================================= */
  const DG = { coat: '#24383c', coatLt: '#3a5458', skin: '#8a9a7a', skinLt: '#aab89a', hat: '#1a2224', weed: '#3a5a2a',
    iron: '#5a6068', ironLt: '#8a929a', rust: '#7a4a2a', eye: '#7affe0', wood: '#4a3420', woodLt: '#6a4c30',
    tent: '#86708e', tentDk: '#54425c', sucker: '#e0c4c8', flesh: '#a8303c' };
  const draugReady = () => Sprites.has('draugmar', 'walk0');
  // Augen, Bauchwunde und Laterne je Bild in Bildpixeln (aus der Form in tools/sprite-generator.js), für ihr Glimmen
  const DG_GLUT = {
    walk0: [[23, -111], [3, -61], [-42, -100]], walk1: [[23, -112], [3, -62], [-44, -101]], walk2: [[23, -111], [3, -61], [-45, -100]],
    walk3: [[23, -112], [3, -62], [-44, -101]], lashLowWind: [[15, -113], [0, -60], [-51, -94]], lashLow: [[34, -100], [10, -56], [-33, -101]],
    lashHighWind: [[16, -114], [1, -61], [-50, -95]], lashHigh: [[30, -107], [9, -58], [-36, -102]], slamWind: [[12, -118], [0, -63], [-52, -96]],
    slam: [[37, -94], [11, -54], [-30, -100]], spitWind: [[31, -107], [7, -58], [-38, -102]], cannonWind: [[20, -115], [3, -61], [-47, -98]],
    anchorWind: [[15, -115], [-1, -63], [-52, -96]], anchorSwing: [[34, -105], [10, -57], [-33, -103]], hooked0: [[3, -105], [-7, -57], [-64, -80]],
    hooked1: [[-3, -104], [-9, -55], [-67, -75]], recover: [[21, -97], [2, -57], [-44, -96]], stagger: [[-1, -115], [-5, -59], [-62, -82]],
  };
  function draugFrame(b) {
    if (b.dead) return 'dead';
    switch (b.act) {
      case 'lashLowWind': case 'lashLow': case 'lashHighWind': case 'lashHigh': case 'slamWind': case 'slam':
      case 'spitWind': case 'cannonWind': case 'anchorWind': case 'recover': case 'stagger': return b.act;
      case 'anchorSwing': case 'recall': return 'anchorSwing';
      case 'hooked': return 'hooked' + (Math.floor(b.anim * 6) % 2);
    }
    return 'walk' + (Math.floor(b.vx ? (b.walkT || 0) * 5 : b.anim * 2.2) % 4);      // auch im Stand winden sich die Arme
  }
  // ohne Bogen: grobe Code-Zeichnung (aufgedunsener Kapitän mit Dreispitz auf einem Krakenleib)
  const DG_LASH = { lashLowWind: [-60, -10], lashLow: [130, -8], lashHighWind: [-50, -200], lashHigh: [130, -120], slamWind: [40, -220], slam: [120, -8], cannonWind: [70, -180] };
  function draugBody(c, b, t) {
    const sink = b.dead ? Math.min(60, b.dieT * b.dieT * 12) : 0, k = DRAUG.h / 150;
    c.save();
    c.translate(b.x + shakeOf(b), G + sink);
    c.scale(b.facing * k, k);
    const walk = b.vx ? Math.sin((b.walkT || 0) * 6) : 0;
    for (const [s, col] of [[-1.3, DG.tentDk], [-0.5, DG.tentDk], [0.5, DG.tent], [1.3, DG.tent]]) {
      const tx = s * 44 + walk * 6 * Math.sign(s);
      bend(c, col, 12 - Math.abs(s) * 2, s * 6, -60, s * 30, -20, tx, -6);
      bend(c, col, 5, tx, -6, tx + Math.sign(s) * 14, -2, tx + Math.sign(s) * 16, -14);
    }
    const tip = DG_LASH[b.act] || [-24, -40];
    bend(c, DG.tentDk, 9, -22, -112, (tip[0] - 22) / 2, (tip[1] - 112) / 2 - 30, tip[0], tip[1]);
    poly(c, DG.coat, [-34, -60, 34, -60, 26, -118, -26, -118]);
    oval(c, DG.skin, 6, -76, 26, 22);
    oval(c, DG.skinLt, 12, -82, 14, 10);
    oval(c, DG.flesh, 8, -70, 11, 9);
    oval(c, '#0a2a24', 8, -69, 7, 6);
    poly(c, DG.coatLt, [10, -60, 34, -60, 26, -118, 14, -118]);
    oval(c, DG.skin, 6, -132, 15, 16);
    for (let i = 0; i < 5; i++) limb(c, DG.weed, 3, [-4 + i * 4, -122, -6 + i * 4 + Math.sin(t * 3 + i) * 2, -100]);
    poly(c, DG.hat, [-26, -144, 34, -144, 22, -158, 4, -168, -14, -158]);
    rect(c, DG.eye, 4, -138, 4, 3); rect(c, DG.eye, 14, -138, 4, 3);
    const a = b.act;
    const hand = a === 'anchorWind' ? [-20, -176] : a === 'anchorSwing' || a === 'recall' || a === 'hooked' ? [44, -110] : [30, -90];
    limb(c, DG.coat, 12, [22, -112, hand[0], hand[1]]);
    if (!b.anchor) draugAnchorShape(c, hand[0], hand[1] + 18, 1, a === 'anchorWind' && blinkOn(t, 10));
    c.restore();
  }
  // Anker (Code): Schaft, Stock, Flunken mit Spitzen; hot = glüht weiß
  function draugAnchorShape(c, x, y, s, hot) {
    const col = hot ? '#ffffff' : DG.iron, lt = hot ? '#e8f4ff' : DG.ironLt;
    limb(c, col, 6 * s, [x, y - 30 * s, x, y + 24 * s]);
    limb(c, col, 4 * s, [x - 14 * s, y - 22 * s, x + 14 * s, y - 22 * s]);
    oval(c, lt, x, y - 34 * s, 6 * s, 6 * s);
    bend(c, col, 6 * s, x - 22 * s, y + 8 * s, x, y + 34 * s, x + 22 * s, y + 8 * s);
    poly(c, lt, [x - 26 * s, y + 4 * s, x - 18 * s, y + 6 * s, x - 22 * s, y - 4 * s]);
    poly(c, lt, [x + 26 * s, y + 4 * s, x + 18 * s, y + 6 * s, x + 22 * s, y - 4 * s]);
  }
  function draugSprite(c, b, t) {
    if (!draugReady()) return false;
    const sink = b.dead ? Math.min(40, b.dieT * b.dieT * 10) : 0;
    const o = { flip: b.facing < 0, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' };
    clipGround(c, () => spr(c, Sprites.get('draugmar', draugFrame(b), o), b.x + shakeOf(b), G + sink, b));
    return true;
  }
  // Wrackteile an beiden Rändern: Bordwand mit Spanten und Kanone (gebacken in js/backdrops.js)
  function draugBack(c) { H.wreck(c, Arena.l, G, false); H.wreck(c, Arena.r, G, true); }
  // vorn: der Anker im Flug bzw. verhakt, die Kette zur Hand; glimmende Augen
  function draugFront(c, b, t) {
    const a = b.anchor;
    if (a && !b.dead) {
      const hand = draugHand(b), tug = b.act === 'hooked' ? Math.sin(t * 18) * 3 : 0;
      const Y = G - DRAUG.anchorY, end = a.x - Math.sign(a.x - hand[0]) * 38, n = Math.max(2, Math.round(Math.hypot(end - hand[0], Y - hand[1]) / 14)), sag = b.act === 'hooked' ? 5 : 22, hot = b.act === 'anchorSwing';
      for (let i = 1; i < n; i++) {
        const q = i / n, x = mix(hand[0], end, q), y = mix(hand[1], Y, q) + Math.sin(q * Math.PI) * sag + tug, k = i % 2 ? 'link' : 'link2';
        if (Sprites.has('draugmaranchor', k)) spr(c, Sprites.get('draugmaranchor', k, {}), x, y + 4, null);
        else { box(c, snap(x) - 4, snap(y) - 2, 8, 4, DG.iron); box(c, snap(x) - 2, snap(y) - 1, 4, 2, '#0a0a0c'); }
      }
      if (hot) {      // Luftriss über die ganze Höhe des Schwungs: hier hilft kein Sprung
        glow(c, L().glyphGlow, a.x, Y, 120, 80, 0.7);
        for (let i = 0; i < 9; i++) {
          const y = G - mix(DRAUG.band[0], DRAUG.band[1], (i + 0.5) / 9), l = 60 + ((i * 37 + Math.floor(t * 24) * 53) % 90), m = 1 - Math.abs(i - 1.5) / 9;
          c.save(); c.globalAlpha *= Math.round(m * 0.5 * 10) / 10; box(c, snap(a.dir > 0 ? a.x - l : a.x), snap(y), snap(l), 2, i % 3 ? '#a8c8e8' : '#ffffff'); c.restore();
        }
      }
      if (Sprites.has('draugmaranchor', 'anchor')) spr(c, Sprites.get('draugmaranchor', 'anchor', { flip: a.dir < 0, pal: hot ? 'hot' : 'normal' }), a.x, Y + 60, null);
      else draugAnchorShape(c, a.x, Y, 1.2, hot);
    }
    if (b.act === 'anchorWind' && !b.dead) {
      const hd = draugHand(b);
      glow(c, L().glyphGlow, hd[0], hd[1] - 30, 150, 150, 0.5 + 0.3 * Math.sin(t * 20));
    }
    if (!draugReady() || b.dead) return;
    const h = DG_GLUT[draugFrame(b)], hi = b.phase > 0;
    if (!h) return;
    const at = (p, w, hh, k) => glow(c, L().spiritGlow, b.x + shakeOf(b) + b.facing * p[0] * 2, G + p[1] * 2, w, hh, k);
    at(h[0], hi ? 80 : 60, hi ? 50 : 38, 0.5 + 0.25 * Math.sin(t * (hi ? 10 : 4)));
    at(h[1], hi ? 120 : 90, hi ? 100 : 74, 0.36 + 0.14 * Math.sin(t * (hi ? 7 : 2.4)));
    at(h[2], 70, 70, 0.4 + 0.1 * Math.sin(t * 5.3) + 0.06 * Math.sin(t * 13));
  }
  const draugPortrait = () => (draugReady() ? composePortrait([{ s: Sprites.get('draugmar', 'walk0', { flip: true }), x: 0, y: 0 }], 1) : null);
  // Wappen am Lebensbalken: das Haupt mit dem Dreispitz
  const draugCrest = () => (draugReady() ? composePortrait([{ s: Sprites.get('draugmar', 'walk0', { flip: true }), x: 0, y: 0 }], 1, [-40, -138, 16, -82]) : null);

  /* =========================================================
     Ulgroth, der Aasberg (Feld der Gefallenen, neu v0.8.5)
     Ein Berg aus verwachsenen Gefallenen hinter dem Feld: der Leib (ulgBody) wird in der Kulisse gebacken
     (js/render.js, drawBossDeep), davor liegt die Mode-7-Ebene. Auf dem Feld stehen nur die Scheiterhaufen.
     Geworfene und Kadaver nutzen die Sprites der Gegner (gedreht, vergrößert), die Faust ist einmal gebacken.
     ========================================================= */
  const UG = { dk: '#1a0c0a', base: '#2c1610', md: '#44241a', lt: '#6a3a26', flesh: '#8a7462', fleshDk: '#5a463a', bone: '#c8b89a',
    steel: '#62626a', steelLt: '#9a9aa4', cloth: '#7a2418', clothLt: '#a8402a', maw: '#0c0404', gum: '#5a0e0a', ember: '#ff8a3a', emberDk: '#c84a1a' };
  const UG2 = { base: '#3a120c', md: '#5e1e12', lt: '#8a3220', gum: '#8a1a0e' };   // Zorn (Phase 2)
  const ugPal = (b) => (b.phase > 0 || b.dead ? { ...UG, ...UG2 } : UG);
  // Umriss des Bergs: Versatz zu (Mitte, Fuß); Schultern links und rechts, Scheitel in der Mitte
  const UG_RIDGE = [-292, 0, -272, -52, -244, -94, -216, -152, -172, -178, -132, -162, -106, -192, -80, -236, -40, -262, 0, -258,
    36, -262, 74, -240, 100, -196, 128, -166, 168, -182, 212, -156, 242, -96, 272, -52, 292, 0];
  // Höhe des Bergs über dem Fuß an der Stelle dx (aus dem Umriss)
  function ugHeight(dx) {
    for (let i = 0; i < UG_RIDGE.length - 2; i += 2) {
      const x0 = UG_RIDGE[i], x1 = UG_RIDGE[i + 2];
      if (dx >= x0 && dx <= x1) return -mix(UG_RIDGE[i + 1], UG_RIDGE[i + 3], (dx - x0) / ((x1 - x0) || 1));
    }
    return 0;
  }
  // Glutlöcher: je verbranntem Kadaver klafft eines mehr (Versatz zu Mitte und Fuß)
  const UG_HOLES = [[-150, -64], [124, -92], [-58, -44], [182, -44], [-200, -104], [62, -204], [-112, -132], [208, -112],
    [4, -58], [-22, -226], [150, -142], [-172, -30], [92, -42], [-242, -42], [242, -34], [30, -112], [-84, -184], [112, -22]];
  // Mäulerkranz: Mitte des großen Mauls über dem Fuß, darum Augen und kleine Mäuler
  const UG_MAW = [0, -150];
  const UG_RING = [[-78, -196, 'eye'], [80, -200, 'eye'], [-104, -128, 'maw'], [106, -132, 'maw'], [-52, -84, 'eye'], [56, -86, 'eye'], [0, -226, 'eye']];
  // so tief steckt der Berg noch hinter dem Horizont (Auftritt) bzw. sackt er zusammen (Todeskampf)
  const ugSink = (b) => (b.mode === 'intro' ? (1 - easeOut(clamp((b.introK - 0.25) / 0.6, 0, 1))) * 290 : 0) + (b.dead ? b.dieT * b.dieT * 22 : 0);
  const ugOpen = (b) => clamp((b.roar || 0) * 1.6, 0, 1) * 0.5 + (b.act === 'throw' ? 0.35 : b.act === 'reach' ? 0.15 : b.act === 'fistWind' ? 0.25 : 0);

  function ugArm(c, P, sx, sy, hx, hy, side, hand) {
    const ex = (sx + hx) / 2 + side * 46, ey = (sy + hy) / 2 - 34;
    limb(c, UG.dk, 58, [sx, sy, ex, ey, hx, hy]);
    limb(c, P.base, 46, [sx, sy, ex, ey, hx, hy]);
    limb(c, P.md, 20, [sx + 6, sy - 10, ex + 6, ey - 10, hx + 4, hy - 8]);
    // Leiber und Schilde im Arm
    for (let i = 0; i < 6; i++) {
      const k = (i + 0.5) / 6, ax = k < 0.5 ? mix(sx, ex, k * 2) : mix(ex, hx, k * 2 - 1), ay = k < 0.5 ? mix(sy, ey, k * 2) : mix(ey, hy, k * 2 - 1);
      if (i % 3 === 1) { oval(c, UG.steel, ax, ay, 9, 9); oval(c, UG.steelLt, ax + 2, ay - 2, 4, 4); }
      else { oval(c, i % 2 ? UG.flesh : UG.fleshDk, ax, ay + (i % 2 ? 6 : -6), 13, 5, 0.6 * side + i); oval(c, UG.bone, ax + side * 11, ay + (i % 2 ? 3 : -9), 4, 4); }
    }
    if (!hand) return;
    // Pranke: ein Klumpen mit Knöcheln aus Schilden
    oval(c, UG.dk, hx, hy, 40, 34);
    oval(c, P.base, hx, hy, 35, 29);
    oval(c, P.md, hx + 6, hy - 8, 22, 16);
    for (let i = -1; i <= 1; i++) { oval(c, UG.steel, hx + i * 22, hy + 18, 10, 9); oval(c, UG.steelLt, hx + i * 22 + 2, hy + 15, 4, 3); }
    limb(c, UG.dk, 3, [hx - 20, hy - 34, hx - 34, hy - 70]); limb(c, UG.dk, 3, [hx + 16, hy - 34, hx + 28, hy - 74]);
  }

  function ulgBody(c, b, t) {
    const P = ugPal(b), cx = b.x + shakeOf(b), B = G - ULG.base + ugSink(b);
    const side = b.side || 1, alive = !b.dead;
    // ruhender Arm hinten, dann der Berg, dann der handelnde Arm davor
    const sh = (s) => [cx + s * 196, B - 150];
    const rest = [cx - side * ULG_POSE.rest[0], B + ULG_POSE.rest[1] + Math.sin(t * 1.3) * 4];
    ugArm(c, P, sh(-side)[0], sh(-side)[1], rest[0], rest[1], -side, true);

    // Umriss und Schichten (Licht von oben rechts)
    const pts = [];
    for (let i = 0; i < UG_RIDGE.length; i += 2) pts.push(cx + UG_RIDGE[i], B + UG_RIDGE[i + 1]);
    poly(c, UG.dk, pts);
    const inner = (k, dx, dy) => { const o = []; for (let i = 0; i < UG_RIDGE.length; i += 2) o.push(cx + UG_RIDGE[i] * k + dx, B + UG_RIDGE[i + 1] * k + dy); return o; };
    poly(c, P.base, inner(0.97, 0, 0));
    poly(c, P.md, inner(0.8, 26, -8));
    poly(c, P.lt, inner(0.42, 60, -96));
    // Speere und Lanzen ragen aus dem Kamm
    for (let i = 0; i < 26; i++) {
      const dx = -270 + i * 21.5 + (hash(i * 3.7) - 0.5) * 14, y0 = B - ugHeight(dx) + 10;
      const len = 26 + hash(i * 9.1) * 44, lean = (hash(i * 5.3) - 0.5) * 30 + dx * 0.05;
      limb(c, UG.dk, 3, [cx + dx, y0, cx + dx + lean, y0 - len]);
      if (i % 3 === 0) rect(c, UG.steelLt, cx + dx + lean - 2, y0 - len - 6, 4, 8);
    }
    // zerfetzte Banner auf Scheitel und Schultern
    for (const [dx, hgt, w] of [[-196, 62, 34], [22, 70, 40], [176, 56, 30]]) {
      const x0 = cx + dx, y0 = B - ugHeight(dx);
      rect(c, UG.dk, x0 - 2, y0 - hgt, 4, hgt + 6);
      const sw = Math.sin(t * 2.4 + dx) * 6;
      poly(c, P === UG ? UG.cloth : UG.clothLt, [x0 + 2, y0 - hgt, x0 + w + sw, y0 - hgt + 8, x0 + w - 8 + sw, y0 - hgt + 20, x0 + w - 2 + sw * 0.5, y0 - hgt + 34, x0 + 2, y0 - hgt + 30]);
    }
    // die Gefallenen im Leib: Körper, Helme, Schilde (fest verteilt)
    for (let i = 0; i < 64; i++) {
      const dx = (hash(i * 2.3) - 0.5) * 540, up = hash(i * 6.1) * 240, top = ugHeight(dx);
      if (up > top - 18 || up < 4) continue;
      const x = cx + dx, y = B - up, kind = i % 5;
      if (Math.hypot(dx - UG_MAW[0], (-up - UG_MAW[1]) * 0.8) < 62) continue;   // das große Maul bleibt frei
      if (kind === 0) { oval(c, UG.steel, x, y, 10, 10); oval(c, UG.steelLt, x + 2, y - 3, 5, 4); rect(c, UG.dk, x - 1, y - 9, 2, 18); }
      else if (kind === 1) { oval(c, UG.dk, x, y, 8, 9); oval(c, UG.steel, x, y - 1, 6, 7); rect(c, UG.dk, x - 5, y, 10, 2); }
      else {
        const rot = (hash(i * 4.9) - 0.5) * 1.6;
        oval(c, kind === 2 ? UG.flesh : UG.fleshDk, x, y, 15, 5, rot);
        oval(c, UG.bone, x + Math.cos(rot) * 16, y + Math.sin(rot) * 16, 4, 4);
        limb(c, kind === 2 ? UG.flesh : UG.fleshDk, 3, [x - Math.cos(rot) * 12, y - Math.sin(rot) * 12, x - Math.cos(rot) * 20 + 4, y - Math.sin(rot) * 20 + 8]);
      }
    }
    // Glutlöcher
    const nh = Math.min(UG_HOLES.length, b.burned || 0);
    for (let i = 0; i < nh; i++) {
      const [dx, dy] = UG_HOLES[i], x = cx + dx, y = B + dy;
      oval(c, UG.emberDk, x, y, 17, 12);
      oval(c, UG.maw, x, y + 1, 13, 9);
      if (alive && Math.sin(t * 9 + i * 2.1) > -0.2) oval(c, UG.ember, x, y + 5, 7, 3);
    }
    // Mäulerkranz
    const open = ugOpen(b), mx = cx + UG_MAW[0], my = B + UG_MAW[1];
    const mrx = 34 + open * 8, mry = 40 + open * 34;
    oval(c, UG.dk, mx, my, mrx + 8, mry + 8);
    oval(c, P.gum, mx, my, mrx + 2, mry + 2);
    oval(c, UG.maw, mx, my + 2, mrx - 6, mry - 6);
    for (let i = -2; i <= 2; i++) {             // Reißzähne aus Rippen und Speerspitzen
      const tx = mx + i * (mrx * 0.36), ty = my - mry * Math.sqrt(Math.max(0.05, 1 - (i * 0.36) ** 2)) + 4;
      poly(c, UG.bone, [tx - 5, ty, tx + 5, ty, tx, ty + 16 + (i % 2 ? 0 : 6)]);
      const by = my + mry * Math.sqrt(Math.max(0.05, 1 - (i * 0.36) ** 2)) - 4;
      poly(c, UG.bone, [tx - 5, by, tx + 5, by, tx, by - 14 - (i % 2 ? 6 : 0)]);
    }
    if (alive && open > 0.2) oval(c, UG.emberDk, mx, my + mry * 0.3, mrx * 0.5, mry * 0.3);
    for (const [dx, dy, kind] of UG_RING) {
      const x = cx + dx, y = B + dy;
      if (kind === 'maw') {
        oval(c, UG.dk, x, y, 20, 15 + open * 8); oval(c, UG.maw, x, y, 15, 10 + open * 8);
        for (let i = -1; i <= 1; i++) poly(c, UG.bone, [x + i * 8 - 3, y - 9 - open * 6, x + i * 8 + 3, y - 9 - open * 6, x + i * 8, y - 2]);
      } else {
        oval(c, UG.dk, x, y, 12, 9);
        if (alive) { oval(c, b.phase > 0 ? '#ffd34a' : UG.ember, x, y, 8, 5); oval(c, '#fff6c0', x + 1, y - 1, 3, 2); }
      }
    }
    // handelnder Arm (im Faustschlag zeichnet die Gefahr die Faust selbst)
    const hx = b.handX === undefined ? cx + side * ULG_POSE.rest[0] : b.handX + shakeOf(b), hy = (b.handY === undefined ? B : b.handY + ugSink(b));
    ugArm(c, P, sh(side)[0], sh(side)[1], hx, hy, side, b.act !== 'fist');
    // im Griff: ein Gefallener, bevor er fliegt
    if (b.act === 'reach' && b.at < 0.5) { oval(c, UG.flesh, hx, hy - 6, 16, 7, 0.4); oval(c, UG.bone, hx + 16, hy - 12, 5, 5); }
  }

  // über der Ebene, ungebacken: Glühen der Augen, des Mauls und der Glutlöcher
  function ulgDeepOver(c, b, t) {
    if (b.dead && b.dieT > 1.2) return;
    const cx = b.x + shakeOf(b), sink = ugSink(b), B = G - ULG.base + sink, hor = G - ULG.base - 22;
    const p2 = b.phase > 0, fl = 0.5 + 0.2 * Math.sin(t * (p2 ? 9 : 4));
    for (const [dx, dy, kind] of UG_RING) {
      if (kind !== 'eye' || B + dy > hor) continue;
      glow(c, L().fireGlow, cx + dx, B + dy, p2 ? 70 : 50, p2 ? 44 : 32, fl + (p2 ? 0.2 : 0));
    }
    const open = ugOpen(b);
    if (open > 0.1 && B + UG_MAW[1] < hor) glow(c, L().fireGlow, cx + UG_MAW[0], B + UG_MAW[1] + 10, 150, 130, open);
    const nh = Math.min(UG_HOLES.length, b.burned || 0);
    for (let i = 0; i < nh; i++) {
      const [dx, dy] = UG_HOLES[i];
      if (B + dy < hor) glow(c, L().fireGlow, cx + dx, B + dy, 60, 44, 0.45 + 0.2 * Math.sin(t * 7 + i * 1.7));
    }
  }

  // ein Scheiterhaufen: Holzstoß mit Pfahl; lit = 0…1 (entfacht)
  function ugPyre(c, x, t, lit, seed) {
    const X = snap(x);
    c.save(); c.globalAlpha *= 0.5; pixEllipse(c, X, G + 2, 48, 6, '#000000'); c.restore();
    box(c, X - 3, G - 104, 6, 104, '#140a08'); box(c, X - 3, G - 104, 2, 104, '#3a2014');       // Pfahl
    box(c, X - 16, G - 88, 32, 4, '#140a08');
    pixEllipse(c, X, G - 98, 6, 7, lit > 0 ? '#3a2a22' : '#b0a494'); box(c, X - 2, G - 100, 2, 2, '#0c0404'); box(c, X + 2, G - 100, 2, 2, '#0c0404');   // Schädel am Pfahl
    for (let r = 0; r < 4; r++) {              // Holzstoß: Lagen über Kreuz
      const y = G - 10 - r * 10, w = 68 - r * 12;
      if (r % 2) for (let k = 0; k < 4 - (r >> 1); k++) { const lx = X - w / 2 + 6 + k * ((w - 12) / Math.max(1, 3 - (r >> 1))); pixEllipse(c, lx, y + 5, 6, 5, '#1e120a'); pixEllipse(c, lx, y + 5, 4, 3, lit > 0 ? '#c84a1a' : '#4a3020'); }
      else { box(c, X - w / 2, y, w, 10, '#1e120a'); box(c, X - w / 2 + 2, y + 2, w - 4, 3, lit > 0 ? '#6a2a14' : '#4a3020'); box(c, X - w / 2 + 2, y + 7, w - 4, 1, '#0c0604'); }
    }
    if (lit > 0) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const fx = X - 26 + i * 10.4, mid = 1 - Math.abs(i - 2.5) / 3.2;
        H.flame(c, fx, G - 22, 9 + mid * 5, (44 + mid * 70 + Math.sin(t * 15 + i * 1.7 + seed) * 12) * lit, Math.sin(t * 9 + i + seed) * 5, i % 2 ? 'rgba(255,140,40,0.78)' : 'rgba(255,214,96,0.62)');
      }
      c.restore();
    } else {
      // kalt: ein dünner Rauchfaden
      for (let k = 0; k < 5; k++) {
        const q = ((t * 0.35 + k / 5 + seed * 0.37) % 1);
        c.save(); c.globalAlpha *= qa(0.5 * (1 - q)); box(c, X - 4 + Math.sin(q * 6 + k) * 8, G - 50 - q * 90, 6 + q * 6, 4, '#4a4248'); c.restore();
      }
    }
  }
  function ulgBack(c, b, t) {
    if (b.introK <= 0.05) return;
    for (let i = 0; i < 2; i++) {
      const lit = i === b.lit && !b.dead ? clamp(0.25 + (b.litT || 0) / 0.5, 0, 1) : 0;
      ugPyre(c, ulgPyreX(i), t, b.mode === 'intro' ? lit * clamp((b.introK - 0.6) / 0.3, 0, 1) : lit, i * 3);
    }
  }
  function ulgFront(c, b, t) {
    if (b.dead || b.introK < 0.7) return;
    const x = ulgPyreX(b.lit), k = clamp((b.litT || 0) / 0.5, 0, 1);
    glow(c, L().fireGlow, x, G - 60, 260, 200, (0.5 + 0.12 * Math.sin(t * 11)) * k);
    // Zeiger über dem brennenden Haufen: hierhin gehört der Kadaver
    if (b.mode === 'fight' && blinkOn(t, 3)) { const y = G - 150 + Math.sin(t * 5) * 4; box(c, x - 8, y, 16, 4, '#ffd34a'); box(c, x - 4, y + 4, 8, 4, '#ffd34a'); box(c, x - 2, y + 8, 4, 2, '#ffd34a'); }
  }

  // Faust (einmal gebacken, wird beim Heranrasen in groben Stufen vergrößert): Fußpunkt unten in der Mitte
  let ugFistImg = null;
  function ugFist() {
    if (ugFistImg) return ugFistImg;
    const W = 168, Hh = 156;
    const lay = H.makeLayer(W, Hh, (c) => {
      pixEllipse(c, 84, 84, 80, 64, UG.dk);
      pixEllipse(c, 84, 82, 74, 58, UG.base);
      pixEllipse(c, 98, 64, 52, 36, UG.md);
      pixEllipse(c, 112, 50, 26, 16, UG.lt);
      for (let i = 0; i < 4; i++) {            // Knöchel aus Schilden und Helmen
        const x = 26 + i * 38;
        pixEllipse(c, x, 126, 22, 26, UG.dk); pixEllipse(c, x, 124, 18, 22, i % 2 ? UG.steel : UG.md); pixEllipse(c, x + 4, 116, 8, 8, i % 2 ? UG.steelLt : UG.lt);
        box(c, x + 18, 100, 4, 40, UG.dk);
      }
      pixEllipse(c, 44, 92, 34, 16, UG.dk); pixEllipse(c, 44, 90, 30, 12, UG.md);                 // Daumen
      for (const [x, y, w] of [[60, 52, 30], [110, 84, 26], [84, 28, 22], [30, 66, 20], [130, 60, 22]]) { pixEllipse(c, x, y, w / 2, 5, UG.flesh); pixEllipse(c, x + w / 2 + 2, y - 2, 4, 4, UG.bone); }
      for (const [x, y] of [[72, 74], [124, 40], [40, 44]]) { pixEllipse(c, x, y, 9, 9, UG.steel); pixEllipse(c, x + 2, y - 2, 4, 4, UG.steelLt); }
      box(c, 20, 12, 3, 46, UG.dk); box(c, 140, 8, 3, 50, UG.dk); box(c, 96, 2, 3, 36, UG.dk);     // Speerschäfte
    });
    return (ugFistImg = { cv: lay.c, ax: W / 4, ay: Hh / 2 - 2 });
  }

  /* =========================================================
     Hrimgar, der Frostjarl (Frostpass, v0.7.7)
     Sprites: hrimgar.png (Varianten: naked = ohne Eispanzer, wrath / wrathNaked = Phase 2)
     ========================================================= */
  const HG = { fur: '#5a4a3a', furLt: '#7a6650', skin: '#7a8ca0', skinLt: '#a0b4c8', beard: '#d8e4f0', ice: '#a8dcff', iceLt: '#e8f8ff',
    iceDk: '#4a8ac0', club: '#8ac8f0', clubLt: '#e0f4ff', eye: '#c8f0ff' };
  const hrimReady = () => Sprites.has('hrimgar', 'walk0');
  // Augenmitte je Bild in Bildpixeln (Kopf der Pose aus tools/sprite-generator.js × HGK + [8, -2]), für das Glimmen der Augen
  const HG_HEAD = { walk0: [56, -97], walk1: [56, -98], walk2: [56, -97], walk3: [56, -98], clubWind: [47, -112], club: [64, -87],
    breathWind: [51, -114], breath: [62, -97], spearWind: [49, -109], leapWind: [52, -80], leap: [54, -112], recover: [49, -95], stagger: [37, -112] };
  function hrimFrame(b) {
    if (b.dead) return 'dead';
    switch (b.act) {
      case 'clubWind': case 'club': case 'breathWind': case 'breath': case 'spearWind': case 'leapWind': case 'leap': case 'recover': case 'stagger': return b.act;
    }
    return b.vx ? 'walk' + (Math.floor((b.walkT || 0) * 4) % 4) : 'walk0';
  }
  const hrimPal = (b) => (b.phase > 0 ? (b.armor ? 'wrath' : 'wrathNaked') : (b.armor ? 'normal' : 'naked'));
  // ohne Bogen: grobe Code-Zeichnung (gebückter Riese, die hintere Faust am Boden, Gletscherkeule, darüber der Eisbuckel)
  function hrimBody(c, b, t) {
    const sink = b.dead ? Math.min(60, b.dieT * b.dieT * 12) : 0;
    c.save();
    c.translate(b.x + shakeOf(b), G + (b.y || 0) + sink);
    c.scale(b.facing, 1);
    const walk = b.vx ? Math.sin((b.walkT || 0) * 5) : 0;
    for (const s of [-1, 1]) limb(c, HG.skin, 20, [-20 + s * 14, -92, -20 + s * 14 + walk * s * 8, -10]);
    limb(c, HG.skin, 20, [16, -160, 40, -100, 52 - walk * 10, -14]);                 // Stützarm
    poly(c, HG.fur, [-60, -70, 30, -60, 40, -100, -50, -110]);
    poly(c, HG.skin, [-40, -100, 50, -96, 60, -150, 0, -180, -50, -150]);
    oval(c, HG.skin, 78, -158, 22, 22);
    poly(c, HG.beard, [62, -146, 96, -140, 82, -96, 70, -110]);
    rect(c, HG.eye, 82, -166, 6, 4); rect(c, HG.eye, 92, -166, 6, 4);
    const a = b.act;
    const hand = a === 'clubWind' ? [-4, -248] : a === 'club' ? [124, -92] : a === 'leap' ? [88, -224] : [100, -84];
    limb(c, HG.skinLt, 20, [34, -150, hand[0], hand[1]]);
    limb(c, HG.club, 10, [hand[0], hand[1], hand[0] + (a === 'clubWind' ? -20 : 40), hand[1] + (a === 'clubWind' ? -40 : 30)]);
    if (b.armor) {   // Gletscherbuckel über Rücken und Schultern
      c.globalAlpha = 0.85;
      poly(c, HG.ice, [-56, -110, -60, -150, -30, -200, 10, -200, 40, -170, 30, -140]);
      for (const x of [-48, -28, -8, 12]) poly(c, HG.iceLt, [x - 6, -180 + Math.abs(x) * 0.4, x + 6, -180 + Math.abs(x) * 0.4, x - 4, -214 + Math.abs(x) * 0.4]);
      c.globalAlpha = 1;
    }
    c.restore();
  }
  function hrimBack(c, b, t) {
    if (b.dead) return;
    if (b.act === 'leap' || b.act === 'leapWind') {   // Lawinensprung: Warnring am Landepunkt, Schatten am Boden
      outlineRing(c, b.leapX, G, HRIM.landR, blinkOn(t, 12) ? '#e8f8ff' : '#7ac0f0', b.act === 'leap' ? clamp(1 - b.at / HRIM.leapT, 0, 1) : 0, blinkOn(t, 12));
      if (b.y) { c.save(); c.globalAlpha *= 0.4 * clamp(1 + b.y / 400, 0.3, 1); pixEllipse(c, b.x, G + 2, HRIM.w * 0.5, 9, '#000000'); c.restore(); }
    }
  }
  function hrimSprite(c, b, t) {
    if (!hrimReady()) return false;
    const sink = b.dead ? Math.min(40, b.dieT * b.dieT * 10) : 0;
    const o = { flip: b.facing < 0, white: b.flash > 0, pal: hrimPal(b) };
    clipGround(c, () => spr(c, Sprites.get('hrimgar', hrimFrame(b), o), b.x + shakeOf(b), G + (b.y || 0) + sink, b));
    return true;
  }
  // vorn: Glanz des Panzers, Knirschen beim Nachwachsen, eisblau glimmende Augen
  function hrimFront(c, b, t) {
    if (b.dead) return;
    if (b.armor) glow(c, L().frostGlow, b.x, G - HRIM.h * 0.55, HRIM.w * 2.2, HRIM.h * 1.3, 0.18 + 0.06 * Math.sin(t * 3));
    else if (b.nakedT < 1) glow(c, L().frostGlow, b.x, G - HRIM.h * 0.55, HRIM.w * 2, HRIM.h, 0.4 * (1 - b.nakedT) * (blinkOn(t, 10) ? 1 : 0.6));
    if (b.act === 'breathWind' || b.act === 'breath') glow(c, L().frostGlow, b.x + b.facing * 126, G - 176, 160, 110, 0.6 + 0.3 * Math.sin(t * 20));
    const h = hrimReady() ? HG_HEAD[hrimFrame(b)] : null;
    if (!h) return;
    const x = b.x + shakeOf(b) + b.facing * h[0] * 2, y = G + (b.y || 0) + h[1] * 2;
    glow(c, L().frostGlow, x, y, b.phase > 0 ? 80 : 60, b.phase > 0 ? 46 : 34, 0.55 + 0.25 * Math.sin(t * (b.phase > 0 ? 10 : 4)));
  }
  const hrimPortrait = () => (hrimReady() ? composePortrait([{ s: Sprites.get('hrimgar', 'walk0', { flip: true }), x: 0, y: 0 }], 0.62) : null);

  /* =========================================================
     Der Dünenschlund (Knochenwüste, v0.7.7)
     Sprites: dunemaw.png (Wut: dunemaw-wrath.png) – Kopf und Leib, der aus dem Sand steigt (b.rise)
     ========================================================= */
  const DM = { hide: '#8a6a44', hideLt: '#b89060', hideDk: '#4a3420', plate: '#c8a878', maw: '#3a0e0e', mawLt: '#8a2a20', tooth: '#f0e8d0', eye: '#ffb04a' };
  const mawReady = () => Sprites.has('dunemaw', 'shut');
  function mawFrame(b) {
    if (b.dead) return 'dead';
    if (b.act === 'arc') return Math.floor(b.anim * 8) % 2 ? 'arc1' : 'arc';
    if (b.act === 'surface') return 'open3';
    if (b.act === 'listen' || b.act === 'baited') return 'open' + (Math.floor(b.anim * 6) % 4);      // die Lappen pulsen, die Zahnkränze mahlen
    if (b.act === 'fountainWind' || b.act === 'spitWind') return Math.floor(b.anim * 10) % 2 ? 'roar1' : 'roar';
    return Math.floor(b.anim * 2.5) % 2 ? 'shut1' : 'shut';
  }
  // ohne Bogen: Code-Zeichnung – ein segmentierter Leib mit kreisrundem Schlund voller Zahnringe
  function mawBody(c, b, t) {
    const rise = b.dead ? Math.max(0, 1 - b.dieT * 0.4) : b.rise;
    if (rise <= 0.02) return;
    const H = MAW.h * rise, open = b.act === 'listen' || b.act === 'baited' || b.act === 'surface';
    c.save();
    c.translate(b.x + shakeOf(b), G);
    c.scale(b.facing, 1);
    for (let i = 0; i < 6; i++) {
      const y = -i * (H / 6), w = 60 - i * 3;
      oval(c, i % 2 ? DM.hide : DM.hideLt, Math.sin(i * 0.7) * 6, y - 20, w, 26);
      rect(c, DM.plate, -w * 0.6, y - 30, w * 1.2, 4);
    }
    const hx = 30, hy = -H + 30;
    oval(c, DM.hideDk, hx, hy, 52, 46);
    oval(c, open ? DM.maw : DM.hide, hx + 14, hy, open ? 38 : 30, open ? 36 : 20);
    if (open) for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + r * 0.3, rr = 32 - r * 12;
      poly(c, DM.tooth, [hx + 14 + Math.cos(a) * rr, hy + Math.sin(a) * rr, hx + 14 + Math.cos(a + 0.15) * (rr - 9), hy + Math.sin(a + 0.15) * (rr - 9), hx + 14 + Math.cos(a - 0.15) * (rr - 9), hy + Math.sin(a - 0.15) * (rr - 9)]);
    }
    c.restore();
  }
  function mawSprite(c, b, t) {
    if (!mawReady()) return false;
    const rise = b.dead ? Math.max(0, 1 - b.dieT * 0.4) : b.rise;
    if (rise <= 0.02) return true;
    const o = { flip: b.facing < 0, white: b.flash > 0, pal: b.phase > 0 ? 'wrath' : 'normal' };
    // aus dem Sand steigend: unterhalb der Bodenzeile abgeschnitten
    clipGround(c, () => spr(c, Sprites.get('dunemaw', mawFrame(b), o), b.x + shakeOf(b), G + (1 - rise) * MAW.h * 1.1, b));
    return true;
  }
  // aufgeworfener Sand: unruhiger Wall mit hellem Kamm, rieselt in groben Schritten
  function mawSand(c, x, hw, hh, t, seed) {
    const tick = Math.floor(t * 7);
    for (let dx = -hw; dx < hw; dx += 2) {
      const u = dx / hw, lump = 0.72 + 0.18 * Math.sin(dx * 0.19 + seed) + 0.1 * Math.sin(dx * 0.53 + seed * 3 + tick * 0.9);
      const y = snap(G - hh * Math.pow(1 - u * u, 0.7) * lump), X = snap(x + dx);
      box(c, X, y, 2, G + 6 - y, '#4a2a18');
      box(c, X, y, 2, Math.min(8, G + 6 - y), '#8a5a34');
      box(c, X, y, 2, 2, (dx / 2 + tick) % 7 ? '#c08a54' : '#e8bc84');
    }
  }
  // Austrittsstellen: im Bogen taucht er hinten und vorn in den Sand
  const mawHoles = (b) => (b.act === 'arc' ? [[-b.facing * 170, 62], [b.facing * 128, 46]] : [[-b.facing * 4, 92]]);
  // hinten: der Wall hinter dem Leib
  function mawBack(c, b, t) {
    if (b.rise <= 0.05 && !b.dead) return;
    const k = b.dead ? Math.max(0, 1 - b.dieT * 0.4) : Math.min(1, b.rise * 1.5);
    for (const [dx, hw] of mawHoles(b)) { pixEllipse(c, b.x + dx, G + 2, hw + 10, 8, '#4a2a18'); mawSand(c, b.x + dx, hw, 26 * k, t, 1); }
  }
  // Augen je Bild in Bildpixeln ab Fußpunkt (y nach oben), am Bogen gemessen; lauschend sind sie abgewandt
  const MAW_EYES = { shut: [2, 113], shut1: [4, 111], roar: [-14, 106], roar1: [-15, 106], arc: [40, 44], arc1: [39, 45] };
  function mawFront(c, b, t) {
    if (b.rise <= 0.05 && !b.dead) return;
    const k = b.dead ? Math.max(0, 1 - b.dieT * 0.4) : Math.min(1, b.rise * 1.5), sink = (1 - b.rise) * MAW.h * 1.1;
    if (!b.dead && b.rise >= 0.3) {
      const open = b.act === 'listen' || b.act === 'baited', p2 = b.phase > 0;
      if (open) glow(c, b.phase > 0 ? L().fireGlow : L().sandGlow, b.x + b.facing * 72, G - 104, 130, 130, 0.35 + 0.15 * Math.sin(t * 6));
      const eye = mawReady() ? MAW_EYES[mawFrame(b)] : [10, 105];
      if (eye && G - eye[1] * 2 + sink < G) glow(c, L().fireGlow, b.x + b.facing * eye[0] * 2, G - eye[1] * 2 + sink, p2 ? 60 : 44, p2 ? 40 : 30, 0.45 + 0.25 * Math.sin(t * 5));
      // Sand rinnt aus den Fugen der Platten
      if (b.act !== 'arc') for (let i = 0; i < 9; i++) {
        const q = (t * (0.7 + (i % 3) * 0.12) + i * 0.37) % 1, y = G - 196 + (i * 53) % 150 + sink + q * q * 70;
        if (y > G - 10) continue;
        c.save(); c.globalAlpha = q < 0.6 ? 0.9 : 0.5;
        box(c, snap(b.x + b.facing * (-58 + (i * 37) % 96)), snap(y), 2, q > 0.4 ? 6 : 4, i % 2 ? '#e0b47c' : '#b47e4a');
        c.restore();
      }
    }
    // vorn: der Wall verdeckt, wo der Leib im Boden steckt
    mawHoles(b).forEach(([dx, hw], i) => mawSand(c, b.x + dx + 4, hw * 0.9, 15 * k, t, 4 + i));
  }
  const mawPortrait = () => (mawReady() ? composePortrait([{ s: Sprites.get('dunemaw', 'open0', { flip: true }), x: 0, y: 0 }], 0.55) : null);

  /* =========================================================
     Ignareth, die Aschenschwinge (Drachenhort, v0.7.8; neu v0.8.3, Sprites seit v0.10.7)
     Höhlenmaul am rechten Rand, daraus Hals, Haupt (schaut nach links) und eine Vorderpranke.
     Haupt: b.hx/b.hy (Mitte), b.open (Rachen 0…1); Pranke: b.paw (0…1 erhoben, < 0 aufgeschlagen).
     Sprites in igSprite; Leuchten (Augen, Rachen, Glut im Hals, Benommenheit) kommt in igFront darüber.
     ========================================================= */
  const IG = { scale: '#2a1c1a', scaleLt: '#4a2e26', scaleDk: '#140c0c', belly: '#c89a5a', bellyLt: '#e8c080',
    horn: '#d8c8a8', hornDk: '#8a7a60', eye: '#ffb030', ember: '#ff7a2a', mouth: '#4a0808',
    rock: '#241a1e', rockLt: '#3a2e34', rockHi: '#54464c', cave: '#07040a', gold: '#a8781e', goldLt: '#e0b040', goldHi: '#ffe080' };
  const IG2 = { scale: '#4a1e16', scaleLt: '#7a3424', scaleDk: '#1e0c0a', belly: '#d8a060', bellyLt: '#f0c888' };   // Zorn (Phase 2)
  const igPal = (b) => (b.phase > 0 || b.dead ? { ...IG, ...IG2 } : IG);
  // Kopfpunkte relativ zum Kiefergelenk; der Oberkopf hebt sich beim Öffnen leicht, der Unterkiefer sinkt
  const igHinge = (b) => ({ x: b.hx + 45 + shakeOf(b), y: b.hy + 12 });
  const igUp = (b) => clamp(b.open || 0, 0, 1) * 0.22;
  const igDn = (b) => -clamp(b.open || 0, 0, 1) * 0.55;
  function igPt(b, x, y, a = igUp(b)) {
    const h = igHinge(b), cs = Math.cos(a), sn = Math.sin(a);
    return { x: h.x + x * cs - y * sn, y: h.y + x * sn + y * cs };
  }
  const igDazed = (b) => b.act === 'dazeIn' || b.act === 'daze';

  // Felswand am rechten Rand mit dem Höhlenloch, aus dem Hals und Pranke ragen
  const IG_HOLE = { dx: 70, dy: -190, rx: 74, ry: 120 };
  function igCave(c, b, P) {
    const x = b.x, hx = x + IG_HOLE.dx, hy = G + IG_HOLE.dy;
    poly(c, P.rock, [x - 20, G, x - 6, G - 120, x - 24, G - 230, x + 4, G - 340, x + 40, G - 420, x + 240, G - 420, x + 240, G]);
    poly(c, P.rockLt, [x - 20, G, x - 6, G - 120, x - 24, G - 230, x + 4, G - 340, x + 40, G - 420, x + 56, G - 420, x + 22, G - 340, x - 4, G - 230, x + 12, G - 120, x + 2, G]);
    for (const [dx, dy] of [[30, -380], [150, -360], [190, -60], [110, -30]]) rect(c, P.rockHi, x + dx, G + dy, 26, 3);
    oval(c, P.rockLt, hx - 4, hy, IG_HOLE.rx + 12, IG_HOLE.ry + 12);
    oval(c, P.cave, hx, hy, IG_HOLE.rx, IG_HOLE.ry);
  }
  // oberer und unterer Rand des Lochs über Hals und Pranke: sie kommen aus dem Dunkel
  function igCaveLip(c, b, P) {
    const hx = b.x + IG_HOLE.dx, hy = G + IG_HOLE.dy, rx = IG_HOLE.rx + 12, ry = IG_HOLE.ry + 12;
    const arc = (a0, a1, th) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; pts.push(hx - 4 + Math.cos(a) * rx, hy + Math.sin(a) * ry); }
      for (let i = 8; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 8; pts.push(hx - 4 + Math.cos(a) * (rx - th), hy + Math.sin(a) * (ry - th)); }
      return pts;
    };
    poly(c, P.rockLt, arc(Math.PI * 1.08, Math.PI * 1.62, 16));
    poly(c, P.rock, arc(Math.PI * 0.62, Math.PI * 0.86, 14));
    for (const [dx, dy, l] of [[-30, -100, 22], [0, -114, 30], [32, -118, 18]]) poly(c, P.rockLt, [hx + dx - 8, hy + dy, hx + dx + 8, hy + dy - 4, hx + dx + 1, hy + dy + l]);
  }
  function igGold(c, b, P, t) {
    const x = b.x;
    oval(c, P.gold, x + 40, G - 4, 140, 26);
    oval(c, P.goldLt, x + 10, G - 12, 90, 16);
    oval(c, P.goldLt, x + 110, G - 8, 60, 12);
    for (let i = 0; i < 12; i++) rect(c, i % 3 ? P.goldHi : '#fff6c0', x - 80 + i * 17 + (i % 2) * 5, G - 10 - (i % 4) * 5, 4, 2);
    // ein Kelch und ein Helm im Hort
    rect(c, P.goldLt, x - 30, G - 30, 12, 18); rect(c, P.goldHi, x - 34, G - 32, 20, 4);
    oval(c, '#8a8a92', x + 80, G - 22, 16, 12); rect(c, '#5a5a62', x + 66, G - 22, 28, 4);
  }
  function igNeck(c, b, P) {
    const B = { x: b.x + IG_HOLE.dx + 30, y: G + IG_HOLE.dy - 10 }, A = igPt(b, 30, -20);
    const C = { x: (A.x + B.x) / 2 + 10, y: Math.min(A.y, B.y) - 34 };
    bend(c, P.scale, 76, B.x, B.y, C.x, C.y, A.x, A.y);
    bend(c, P.belly, 22, B.x, B.y + 28, C.x, C.y + 30, A.x + 4, A.y + 26);
    // Rückenzacken und Schuppenbänder entlang des Halses
    for (let i = 1; i < 8; i++) {
      const q = i / 8, u = 1 - q;
      const px = u * u * B.x + 2 * u * q * C.x + q * q * A.x, py = u * u * B.y + 2 * u * q * C.y + q * q * A.y;
      const tx = 2 * u * (C.x - B.x) + 2 * q * (A.x - C.x), ty = 2 * u * (C.y - B.y) + 2 * q * (A.y - C.y), n = Math.hypot(tx, ty) || 1;
      const nx = -ty / n, ny = tx / n;    // Normale nach oben (Hals läuft nach links)
      poly(c, P.scaleDk, [px + nx * 30 - tx / n * 10, py + ny * 30 - ty / n * 10, px + nx * 56, py + ny * 56, px + nx * 30 + tx / n * 10, py + ny * 30 + ty / n * 10]);
      limb(c, P.scaleLt, 4, [px + nx * 22, py + ny * 22, px - nx * 6, py - ny * 6]);
    }
  }
  function igPaw(c, b, P) {
    const up = Math.max(0, b.paw || 0);
    const S = { x: b.x + IG_HOLE.dx + 10, y: G + IG_HOLE.dy + 70 }, Pw = { x: b.x - 95, y: G - 16 - up * 160 };
    const E = { x: (S.x + Pw.x) / 2 + 20, y: (S.y + Pw.y) / 2 - 40 - up * 30 };
    limb(c, P.scale, 50, [S.x, S.y, E.x, E.y, Pw.x + 10, Pw.y - 10]);
    limb(c, P.scaleLt, 10, [E.x - 10, E.y - 18, Pw.x + 16, Pw.y - 26]);
    oval(c, P.scale, Pw.x, Pw.y, 44, 22);
    oval(c, P.scaleLt, Pw.x + 6, Pw.y - 10, 26, 8);
    for (const dx of [-44, -22, 0]) poly(c, P.horn, [Pw.x + dx - 2, Pw.y + 6, Pw.x + dx + 12, Pw.y + 6, Pw.x + dx - 10, Pw.y + 22]);
  }
  function igHeadShape(c, b, P, t) {
    const h = igHinge(b), dz = igDazed(b) || b.dead;
    // Unterkiefer
    c.save(); c.translate(h.x, h.y); c.rotate(igDn(b));
    poly(c, P.scale, [0, -2, -148, 2, -140, 20, -60, 26, 10, 22]);
    poly(c, P.belly, [-20, 14, -136, 14, -140, 20, -60, 26, -10, 24]);
    for (let i = 0; i < 6; i++) poly(c, '#e8dcc8', [-134 + i * 22, 2, -126 + i * 22, 2, -130 + i * 22, -10]);
    c.restore();
    // Rachen
    if ((b.open || 0) > 0.06) {
      const U = igPt(b, -150, -4), Lw = igPt(b, -144, 2, igDn(b)), Mid = igPt(b, -20, 6, igDn(b) * 0.5);
      poly(c, P.mouth, [h.x, h.y, U.x, U.y, Mid.x - 40, Mid.y + 6, Lw.x, Lw.y]);
      const fire = b.act === 'sweepWind' || b.act === 'sweep' || b.act === 'lob' || b.act === 'lobWind';
      if (fire) poly(c, '#ff7a2a', [h.x - 20, h.y, (U.x + Lw.x) / 2 + 20, (U.y + Lw.y) / 2, Mid.x - 30, Mid.y]);
    }
    // Oberkopf
    c.save(); c.translate(h.x, h.y); c.rotate(igUp(b));
    // Hörner (hinten zuerst)
    poly(c, P.hornDk, [28, -30, 40, -44, 128, -46, 150, -36, 120, -36]);
    poly(c, P.horn, [16, -44, 34, -56, 110, -96, 150, -92, 104, -78]);
    poly(c, P.hornDk, [104, -78, 150, -92, 136, -84]);
    poly(c, P.scale, [38, -40, -20, -58, -80, -46, -136, -32, -160, -18, -156, -4, -10, 2, 0, 0, 40, -4]);
    poly(c, P.scaleLt, [-20, -58, -80, -46, -136, -32, -132, -26, -80, -38, -24, -48]);
    poly(c, P.scaleDk, [38, -40, 40, -4, 20, -2, 18, -34]);
    // Schuppen und Stirnwulst
    for (let i = 0; i < 6; i++) rect(c, P.scaleDk, -120 + i * 22, -24 + (i % 2) * 4, 10, 3);
    poly(c, P.scaleDk, [-34, -54, -78, -46, -60, -36, -30, -44]);
    for (let i = 0; i < 4; i++) poly(c, P.scaleDk, [-10 + i * 12, -50 + i * 2, 2 + i * 12, -50 + i * 2, -4 + i * 12, -66 + i * 3]);
    // Zähne am Oberkiefer
    for (let i = 0; i < 6; i++) poly(c, '#e8dcc8', [-146 + i * 22, -4, -138 + i * 22, -4, -142 + i * 22, 8]);
    poly(c, '#f4ecdc', [-112, -4, -100, -4, -106, 14]);
    // Nüster und Auge
    oval(c, P.scaleDk, -146, -20, 6, 3);
    oval(c, P.scaleDk, -56, -38, 15, 9);
    if (dz) limb(c, P.eye === IG.eye ? '#8a5a1a' : '#a06a2a', 3, [-68, -38, -44, -36]);
    else { poly(c, P.eye, [-68, -38, -56, -45, -44, -38, -56, -33]); rect(c, '#140404', -57, -44, 2, 10); }
    // Zorn: glühende Risse
    if (b.phase > 0 || b.dead) {
      limb(c, '#ff6a2a', 2, [-100, -30, -84, -20, -90, -8]);
      limb(c, '#ff6a2a', 2, [-10, -48, 6, -30, -4, -14]);
    }
    c.restore();
  }
  function igBody(c, b, t) {
    const P = igPal(b);
    c.save();
    igCave(c, b, P);
    igGold(c, b, P, t);
    // Auftritt: Kopf, Hals und Pranke schieben sich aus dem Dunkel des Mauls
    const k = b.mode === 'intro' ? clamp(b.introK, 0, 1) : 1;
    const reveal = () => { if (k < 1) { c.beginPath(); c.rect(Arena.l - 400, -200, b.x + 40 + k * k * 500 - (Arena.l - 400), G + 400); c.clip(); } };
    c.save(); reveal();
    igNeck(c, b, P);
    igPaw(c, b, P);
    c.restore();
    igCaveLip(c, b, P);
    reveal(); igHeadShape(c, b, P, t);
    c.restore();
  }
  /* Sprites (tools/sprite-generator.js), von hinten nach vorn: Fels mit Höhlenmaul, Halsringe entlang einer Kurve, Arm mit
     Pranke, Hort, Haupt. Fehlt ein Bogen, gilt die Code-Zeichnung igBody. */
  const igReady = () => Sprites.has('ignarethhead', 'shut') && Sprites.has('ignarethneck', 'g0a0') && Sprites.has('ignarethpaw', 'rest') && Sprites.has('ignarethden', 'back');
  // Neigung der Schnauze und Öffnung des Kiefers je Bild (rad, wie im Generator) – für Hals, Rachen- und Augenglut
  const IG_FR = { shut: [0, 0], shut1: [0.03, 0.06], blink: [0, 0], snarl: [0.06, 0.24], open: [0.1, 0.42], breath: [0.24, 0.64], breath1: [0.27, 0.68],
    rear: [0.42, 0.3], lob: [0.46, 0.66], bite: [0.26, 0.62], daze: [0.02, 0.12], daze1: [0.05, 0.16], dead: [0.03, 0.2] };
  function igHeadFrame(b) {
    const flick = Math.floor(b.anim * 12) % 2;
    if (b.dead) return 'dead';
    if (b.mode === 'phase' || (b.mode === 'intro' && b.introK > 0.65 && b.introK < 0.95)) return 'bite';      // Brüllen
    switch (b.act) {
      case 'dazeIn': return 'bite';
      case 'daze': return Math.floor(b.anim * 1.6) % 2 ? 'daze1' : 'daze';
      case 'sweepWind': return b.open > 0.4 ? 'open' : 'snarl';
      case 'sweep': return flick ? 'breath1' : 'breath';
      case 'lobWind': return b.open > 0.25 ? 'rear' : 'snarl';
      case 'lob': return 'lob';
      case 'bite': return 'bite';
      case 'biteWind': case 'biteRec': case 'stompWind': case 'dazeOut': return 'snarl';
    }
    if (b.shake > 1 || b.open > 0.3) return 'snarl';
    if (b.anim % 3.7 < 0.14) return 'blink';
    return Math.sin(b.anim * 1.6) > 0 ? 'shut1' : 'shut';
  }
  // Punkt am Haupt: (x, y) in Bildpixeln ab Kiefergelenk, x zur Schnauze, y nach oben; a = Neigung
  function igHead(b, x, y, a) {
    const h = igHinge(b), cs = Math.cos(a), sn = Math.sin(a);
    return { x: h.x - 2 * (x * cs - y * sn), y: h.y - 2 * (x * sn + y * cs) };
  }
  const igEye = (b) => igHead(b, 18, 13, IG_FR[igHeadFrame(b)][0]);
  const igMouth = (b) => { const [p, j] = IG_FR[igHeadFrame(b)]; return igHead(b, 58, 0, p - j / 2); };
  /* Hals: Kurve fester Länge vom Leib in der Höhle zum Nacken. Zieht sie den Kopf zurück, bäumt er sich auf, beim Biss streckt er
     sich. LEN = Länge, STEP = Abstand der Ringe (ihr sichtbares Band) in Einheiten */
  const IG_NECK = { len: 430, step: 18, sizes: 5, from: -75, turn: 15, n: 13, top: 190 };
  let igNeckMemo = null;
  function igNeckRings(b) {
    if (igNeckMemo && igNeckMemo.b === b && igNeckMemo.f === frameNo) return igNeckMemo.out;
    const A = igHead(b, -13, 4, IG_FR[igHeadFrame(b)][0]), B = { x: b.x + 176, y: G - 140 }, N = 40;
    const curve = (h) => {
      const P = [B.x, B.y, B.x - 30, B.y - h, A.x + 84, A.y - h * 0.85, A.x, A.y], out = [];
      let len = 0;
      for (let i = 0; i <= N; i++) {
        const q = i / N, w = 1 - q, k = [w * w * w, 3 * w * w * q, 3 * w * q * q, q * q * q];
        const x = P[0] * k[0] + P[2] * k[1] + P[4] * k[2] + P[6] * k[3], y = P[1] * k[0] + P[3] * k[1] + P[5] * k[2] + P[7] * k[3];
        if (i) len += Math.hypot(x - out[i - 1].x, y - out[i - 1].y);
        out.push({ x, y, s: len });
      }
      return out;
    };
    let lo = 0, hi = IG_NECK.top;
    for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (curve(m)[N].s < IG_NECK.len) lo = m; else hi = m; }
    const pts = curve(lo), len = pts[N].s, n = Math.ceil(len / IG_NECK.step), out = [];
    for (let i = 0, j = 1; i <= n; i++) {
      const s = Math.max(0, len - (n - i) * IG_NECK.step);
      while (j < N && pts[j].s < s) j++;
      const p = pts[j - 1], q = pts[j], k = (s - p.s) / (q.s - p.s || 1), deg = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI;
      out.push({ x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), g: clamp(Math.floor((1 - s / len) * IG_NECK.sizes), 0, IG_NECK.sizes - 1),
        a: clamp(Math.round((deg - IG_NECK.from) / IG_NECK.turn), 0, IG_NECK.n - 1) });
    }
    igNeckMemo = { b, f: frameNo, out };
    return out;
  }
  const igPawFrame = (b) => (b.dead ? 'slam' : b.paw > 0.06 ? 'up' + clamp(Math.ceil(b.paw * 8), 1, 8) : b.paw < -0.2 ? 'slam' : Math.sin(b.anim * 0.9) > 0.8 ? 'rest1' : 'rest');
  const IG_PAW = -60;      // Pranke: Abstand der Handfläche zum Höhlenrand (Einheiten)
  function igSprite(c, b, t) {
    if (!igReady()) return false;
    const pal = b.phase > 0 || b.dead ? 'wrath' : 'normal', o = { flip: true, white: b.flash > 0, pal };
    const h = igHinge(b), k = b.mode === 'intro' ? clamp(b.introK, 0, 1) : 1;
    // Auftritt: Haupt, Hals und Pranke schieben sich aus dem Dunkel des Mauls
    const reveal = (fn) => {
      if (k >= 1) { fn(); return; }
      c.save();
      c.beginPath(); c.rect(Arena.l - 400, -200, b.x + 40 + k * k * 500 - (Arena.l - 400), G + 400); c.clip();
      fn();
      c.restore();
    };
    spr(c, Sprites.get('ignarethden', 'back', { flip: true }), b.x, G, b);
    const paw = () => spr(c, Sprites.get('ignarethpaw', igPawFrame(b), o), b.x + IG_PAW, G + 4, b), lifted = b.paw > 0.06;
    reveal(() => {
      for (const r of igNeckRings(b)) spr(c, Sprites.get('ignarethneck', `g${r.g}a${r.a}`, o), r.x, r.y, b);
      if (!lifted) paw();
    });
    spr(c, Sprites.get('ignarethden', 'front', { flip: true }), b.x, G + 6, b);
    reveal(() => {
      clipGround(c, () => spr(c, Sprites.get('ignarethhead', igHeadFrame(b), o), h.x, h.y, b));
      if (lifted) paw();      // die erhobene Pranke kündigt das Stampfen an: immer vor dem Haupt
    });
    return true;
  }
  // Bildnis: Haupt allein
  const igPortrait = () => (igReady() ? composePortrait([{ s: Sprites.get('ignarethhead', 'snarl', { flip: true }), x: 0, y: 0 }], 1) : null);
  // hinten: Schatten unter Kopf und erhobener Pranke
  function igBack(c, b, t) {
    if (b.dead) return;
    const lowK = clamp(1 - (G - b.hy) / 260, 0, 1);
    c.save(); c.globalAlpha *= 0.25 + 0.3 * lowK;
    pixEllipse(c, b.hx - 30, G + 2, 70 + 40 * lowK, 8, '#000000');
    c.restore();
    if (b.paw > 0) { c.save(); c.globalAlpha *= 0.35 + 0.3 * b.paw; pixEllipse(c, b.x - 90, G + 2, 40 + 24 * b.paw, 6, '#000000'); c.restore(); }
  }
  // vorn: Augenglühen, Glut im Rachen vor dem Atem, Sterne über dem benommenen Kopf
  function igFront(c, b, t) {
    if (b.dead) return;
    const p2 = b.phase > 0, pic = igReady(), eye = pic ? igEye(b) : igPt(b, -56, -38), mouth = pic ? igMouth(b) : igPt(b, -140, 0);
    const hidden = b.mode === 'intro' && b.introK < 0.35;
    if (!igDazed(b) && !hidden) {
      const crack = (b.cracks || 0) / IGNA.daze;
      glow(c, L().fireGlow, eye.x, eye.y, (p2 ? 60 : 44) + crack * 30, (p2 ? 40 : 30) + crack * 20, 0.4 + 0.2 * Math.sin(t * (p2 ? 10 : 4)) + crack * 0.2);
    }
    // Atemholen: die Glut steigt durch den Hals ins Maul
    const wind = b.act === 'sweepWind' || b.act === 'lobWind', fire = b.act === 'sweep' || b.act === 'lob';
    if (pic && wind) {
      const rings = igNeckRings(b), q = clamp(1 - b.at / (b.act === 'sweepWind' ? IGNA.sweepWarn : IGNA.lobWind), 0, 1);
      for (let i = 0; i < 3; i++) {
        const r = rings[Math.floor(clamp(q * 1.25 - i * 0.09, 0, 1) * (rings.length - 1))];
        glow(c, L().fireGlow, r.x, r.y, 110 - i * 22, 100 - i * 20, 0.75 - i * 0.18);
      }
    }
    if (wind) glow(c, L().fireGlow, mouth.x + 40, mouth.y, 130, 90, 0.35 + 0.4 * Math.abs(Math.sin(t * 16)));
    if (fire) glow(c, L().fireGlow, mouth.x, mouth.y + 6, 170, 110, 0.85);
    if (b.act === 'sweep') {      // Feuerstrahl vom Rachen hinab zum Boden: erst schmal und hell, vorn breit und rot
      c.save(); c.globalCompositeOperation = 'lighter';
      const x0 = mouth.x + 74, y0 = mouth.y - 4, x1 = mouth.x - 66, y1 = G - 12;
      for (let i = 0; i < 16; i++) {
        const q = (i / 16 + t * 2.6) % 1, x = mix(x0, x1, q), y = mix(y0, y1, q * q) + Math.sin(t * 24 + i * 2.1) * 5 * q, r = 6 + q * 17;
        pixEllipse(c, x, y, r, r * 0.62, q < 0.3 ? 'rgba(255,240,170,0.75)' : q < 0.65 ? 'rgba(255,160,50,0.5)' : 'rgba(230,80,26,0.38)');
      }
      for (let i = 0; i < 4; i++) H.flame(c, x1 - 26 + i * 18, G, 11, 34 + Math.sin(t * 20 + i) * 10, -8, i % 2 ? 'rgba(255,140,40,0.7)' : 'rgba(255,210,90,0.6)');
      c.restore();
    }
    // Rauch aus den Nüstern
    if (pic && !hidden && !wind && !fire && !igDazed(b)) {
      const n = igHead(b, 78, 9, IG_FR[igHeadFrame(b)][0]);
      for (let i = 0; i < 5; i++) {
        const q = (t * 0.55 + i * 0.2) % 1, s = 2 + Math.round(q * 3) * 2;
        c.save(); c.globalAlpha *= 0.4 * (1 - q);
        box(c, snap(n.x - q * 30 + Math.sin(t * 2 + i * 2) * 5), snap(n.y - q * 56), s, s, q < 0.25 ? '#c8623a' : '#7a6a62');
        c.restore();
      }
    }
    if (b.act === 'stompWind') glow(c, L().fireGlow, b.x - 95, G - 40 - b.paw * 160, 90, 60, 0.25 * b.paw);
    if (igDazed(b) || b.act === 'dazeOut') {
      const cx = b.hx - 20, cy = b.hy - 70;
      for (let i = 0; i < 4; i++) {
        const a = t * 4 + i * Math.PI / 2, x = cx + Math.cos(a) * 46, y = cy + Math.sin(a) * 10;
        box(c, snap(x) - 3, snap(y) - 1, 6, 2, '#ffe080'); box(c, snap(x) - 1, snap(y) - 3, 2, 6, '#ffe080');
      }
    }
    glow(c, L().goldGlow, b.x + 30, G - 20, 200, 60, 0.25 + 0.08 * Math.sin(t * 3));
  }
  /* Felsbrocken (liegend, fallend, zurückgetreten): kantiger Block mit Goldadern, je Drehung und Glutstufe einmal gebacken,
     damit das Licht von oben rechts beim Rollen stehen bleibt. Form = Schnitt aus Halbräumen, je Bildpunkt gerechnet */
  const ROCK = { spins: 24, box: 72, r: IGNA.rockR };
  const ROCK_FACES = (() => {
    const r = mulberry32(911), out = [];
    for (let i = 0; i < 26; i++) {
      const z = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996 + r() * 0.9, k = Math.sqrt(1 - z * z);
      out.push([Math.cos(a) * k, Math.sin(a) * k, z, 0.78 + r() * 0.26, 0.74 + r() * 0.44]);
    }
    return out;
  })();
  const ROCK_COLS = [
    [[0, '#0c0706'], [0.25, '#2e211d'], [0.5, '#5c4a40'], [0.75, '#96806a'], [1, '#e8d4a8']],
    [[0, '#100807'], [0.25, '#38201e'], [0.5, '#66403a'], [0.75, '#9a6a54'], [1, '#e0b890']],
    [[0, '#180805'], [0.25, '#54180e'], [0.5, '#8e341a'], [0.75, '#cc6428'], [1, '#ffc070']],
    [[0, '#260a04'], [0.25, '#8a2410'], [0.5, '#cc4e1a'], [0.75, '#f88a30'], [1, '#ffe8a0']],
  ];
  const rockPics = [];
  function bakeRock(heat, n) {
    const a0 = n / ROCK.spins * Math.PI * 2, co = Math.cos(a0), si = Math.sin(a0), half = ROCK.box / 2;
    const F = ROCK_FACES.map(([x, y, z, d, tone]) => [x * co - y * si, x * si + y * co, z, d, tone]);
    const noise = (x, y, z) => Math.sin(x * 5.1 + Math.sin(y * 4.3 + 1.7) * 1.4 + z * 2.2) + Math.sin(y * 6.3 + Math.sin(z * 5.2 + x * 2.6) * 1.5);
    const cols = H.bands([...ROCK_COLS[heat]], 10), vein = heat ? ['#c84a1a', '#ff8a2a', '#fff0a0'][heat - 1] : '#d8a040';
    const veins = [];
    const pic = H.makeLayer(ROCK.box, ROCK.box, (c) => {
      H.dither(c, 0, 0, ROCK.box, ROCK.box, (X, Y) => {
        const x = (X - half) / ROCK.r / 1.1, y = (Y - half) / ROCK.r / 1.02;
        let z1 = 9, z2 = 9, back = -9, hit = null, rim = false;
        for (const f of F) {
          const k = f[3] - f[0] * x - f[1] * y;
          if (Math.abs(f[2]) < 0.03) { if (k < 0) return null; continue; }
          const z = k / f[2];
          if (f[2] > 0) { if (z < z1) { z2 = z1; z1 = z; hit = f; } else if (z < z2) z2 = z; } else if (z > back) back = z;
        }
        if (z1 < back) return null;
        if (z1 - back < 0.16) rim = true;
        const lit = Math.max(0, hit[0] * 0.4 - hit[1] * 0.74 + hit[2] * 0.52), warm = Math.max(0, hit[1] * 0.8 + hit[2] * 0.2);
        const ox = x * co + y * si, oy = -x * si + y * co, v = noise(ox, oy, z1);      // Maserung dreht mit
        if (!rim && Math.abs(v - 0.35) < (heat ? 0.1 + heat * 0.05 : 0.12) && (heat || Math.sin(ox * 9 + oy * 7) > -0.3)) veins.push([X, Y]);
        const edge = z2 - z1 < 0.06 ? (hit[1] < 0.3 ? 0.2 : -0.1) : 0;
        const gx = Math.floor(ox * 11), gy = Math.floor(oy * 11), grit = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5, pit = grit - Math.floor(grit);      // Körnung und Scharten
        return clamp((0.08 + lit * 0.74 + warm * 0.12) * hit[4] + edge + v * 0.05 + (pit - 0.5) * 0.14 - (pit > 0.93 ? 0.2 : 0) - (rim ? 0.2 : 0), 0, 1);
      }, cols);
      for (const [X, Y] of veins) box(c, X - 1, Y - 1, 2, 2, vein);
    });
    return pic;
  }
  const rockPic = (heat, n) => (rockPics[heat * ROCK.spins + n] ||= bakeRock(heat, n));
  let rockWarm = 0;
  const warmRocks = () => { for (let i = 0; i < 12 && rockWarm < ROCK.spins * 4; i++, rockWarm++) rockPic(Math.floor(rockWarm / ROCK.spins), rockWarm % ROCK.spins); return rockWarm < ROCK.spins * 4; };
  // hot = 0…1 Glut
  function igRock(c, x, y, spin, hot) {
    const n = ((Math.round((spin || 0) / (Math.PI * 2) * ROCK.spins) % ROCK.spins) + ROCK.spins) % ROCK.spins;
    c.drawImage(rockPic(hot > 0.6 ? 3 : hot > 0.3 ? 2 : hot > 0 ? 1 : 0, n).c, snap(x) - ROCK.box / 2, snap(y) - ROCK.box / 2, ROCK.box, ROCK.box);
  }

  /* =========================================================
     Malakar, der Sternenfresser (Sternenturm, v0.7.8)
     Sprites: malakar.png (Wut: malakar-wrath.png) – Fußpunkt = Saum der Kutte, er schwebt MALA.hover darüber.
     Die Trugbilder (Phase 2) sind dieselben Bilder, halb durchscheinend und ohne Schatten.
     ========================================================= */
  const MK = { robe: '#2a1a3a', robeLt: '#4a2e62', robeDk: '#140a20', skin: '#b8a8b0', star: '#e8e0ff', rune: '#c08aff', staff: '#5a4a3a' };
  const mkReady = () => Sprites.has('malakar', 'float0');
  const mkY = (b, k = 0) => G - MALA.hover + Math.sin(b.hover * 2 + k) * 5;
  function mkFrame(b) {
    if (b.dead) return 'dead';
    switch (b.act) {
      case 'cast': case 'salvoWind': return 'cast';
      case 'rally': return 'rally';
      case 'starWind': return 'star';
      case 'dazed': return 'dazed';
    }
    return 'float' + (Math.floor(b.hover * 2) % 2);
  }
  // ohne Bogen: Code-Zeichnung – hagere Gestalt in zerschlissener Kutte, Sternenlicht leckt aus der Brust
  function mkBody(c, b, t) {
    c.save();
    c.translate(b.x + shakeOf(b), mkY(b));
    c.scale(b.facing, 1);
    poly(c, MK.robe, [-40, 0, 40, 0, 26, -170, -26, -170]);
    poly(c, MK.robeLt, [6, 0, 40, 0, 26, -170, 8, -170]);
    oval(c, MK.skin, 4, -196, 18, 22);
    poly(c, MK.robeDk, [-24, -180, 26, -180, 10, -226, -14, -224]);
    oval(c, MK.star, 4, -130, 12, 16);
    limb(c, MK.staff, 6, [30, -40, 44, -230]);
    oval(c, MK.rune, 44, -236, 10, 10);
    c.restore();
  }
  function mkSprite(c, b, t) {
    if (!mkReady()) return false;
    const pal = b.phase > 0 ? 'wrath' : 'normal';
    // Trugbilder: halb durchscheinend, verblassen mit dem echten (Teleport, Platztausch) und ahmen sein Ausholen
    // und Zurückspielen nach; benommen ist nur der echte
    const real = mkFrame(b), mimic = real === 'cast' || real === 'star' || real === 'rally';
    H.figs(false);               // nur der echte wirft einen Schatten (mkBack), also gehören Trugbilder nicht auf die Figurenebene
    for (const im of b.images) {
      if (!im.alive) continue;
      const s = Sprites.get('malakar', mimic ? real : 'float' + (Math.floor(b.hover * 2 + 1) % 2), { flip: g.player.x < im.x, pal });
      if (s) H.drawSpriteDissolve(c, s, im.x, mkY(b, im.x * 0.01), 0.72 * (b.fade ?? 1));
    }
    H.figs(true);
    const s = Sprites.get('malakar', mkFrame(b), { flip: b.facing < 0, white: b.flash > 0, pal });
    const a = (b.fade ?? 1) * (b.dead ? clamp(((b.D.dieT || BOSS.dieT) - b.dieT) / 1.0, 0, 1) : 1);
    if (!s) return true;
    if (a < 1) H.drawSpriteDissolve(c, s, b.x + shakeOf(b), mkY(b), a);
    else H.drawSpriteAt(c, s, b.x + shakeOf(b), mkY(b));
    return true;
  }
  // hinten: nur der echte Malakar wirft einen Schatten
  function mkBack(c, b, t) {
    if (b.dead || (b.fade ?? 1) < 0.3) return;
    c.save(); c.globalAlpha *= 0.4;
    pixEllipse(c, b.x, G + 2, 44, 7, '#000000');
    c.restore();
  }
  // vorn: die kreisende Runenbarriere, das Sternenlicht in der Brust, Schimmer der Trugbilder
  function mkFront(c, b, t) {
    if (b.dead) return;
    const cy = G - MALA.hover - MALA.h * 0.5;
    const a = b.fade ?? 1;
    for (const im of b.images) if (im.alive) glow(c, L().arcaneGlow, im.x, cy, 180, 260, (0.25 + 0.08 * Math.sin(t * 3 + im.x)) * a);
    glow(c, L().arcaneGlow, b.x + b.facing * 6, G - MALA.hover - 130, 90, 90, (0.6 + 0.2 * Math.sin(t * 6)) * a);
    if (!b.barrier) return;
    const n = 12, rx = 90, ry = 140;
    glow(c, L().arcaneGlow, b.x, cy, rx * 2.6, ry * 2.2, 0.22 * a);
    for (let i = 0; i < n; i++) {
      const an = t * 0.9 + i * Math.PI * 2 / n, x = b.x + Math.cos(an) * rx, y = cy + Math.sin(an) * ry * 0.92;
      const near = Math.sin(an) > 0;   // vordere Runen heller
      box(c, snap(x) - 4, snap(y) - 4, 8, 8, '#06040a');
      box(c, snap(x) - 3, snap(y) - 3, 6, 6, near ? '#e8dcff' : '#7a5ad8');
      if (near && blinkOn(t + i * 0.13, 4)) box(c, snap(x) - 1, snap(y) - 1, 2, 2, '#ffffff');
    }
  }
  const mkPortrait = () => (mkReady() ? composePortrait([{ s: Sprites.get('malakar', 'float0', { flip: true }), x: 0, y: 0 }], 0.62) : null);

  /* =========================================================
     Boss-Atmosphäre (nur Optik, liest den Zustand nur):
     Farbwelt je Boss, Schein hinter ihm, Bodenschatten, Partikel,
     Lichtstoß beim Phasenwechsel und Lichtstrahlen im Todeskampf.
     ========================================================= */
  // ga: Stärke des eigenen Lichtscheins (H.auraGlow, in render.js aus acc/hot gebacken), kind: Partikelart, cols: Partikelfarben (add = leuchtend),
  // acc/hot/dark: Akzent-, Glut- und Schattenfarbe (Arena-Licht, Titelkarte), bar: Lebensleiste hell → dunkel, frame: Rahmen
  const LOOK = {
    ruins: { ga: 1, kind: 'ember', cols: ['#ff6a3a', '#ffb35a', '#e0302a'], add: true, n: 12,
      acc: '#e0402a', hot: '#ffb07a', dark: '#2a0406', bar: ['#ff7a4a', '#d8302a', '#a81e1e', '#6a1010'], frame: '#c86a3a' },
    forest: { ga: 1, kind: 'spore', cols: ['#d8a8ff', '#9a5ac8', '#efe4f8'], add: true, n: 12,
      acc: '#a050c8', hot: '#e8c0ff', dark: '#14061c', bar: ['#e090ff', '#b050d8', '#7a2a9a', '#4a1460'], frame: '#9a5ab8' },
    swamp: { ga: 1, kind: 'bubble', cols: ['#9aff7a', '#5ac85a', '#c8ffb0'], add: true, n: 14,
      acc: '#4aa06a', hot: '#c8ffb0', dark: '#06140a', bar: ['#a8f07a', '#5ab04a', '#2e7a2e', '#14461a'], frame: '#6a9a5a' },
    cave: { ga: 1, kind: 'dust', cols: ['#d8c8a8', '#a89878', '#e8dcc0'], add: false, n: 14,
      acc: '#b8905a', hot: '#f0d8a8', dark: '#140c06', bar: ['#f0d8a8', '#c8a070', '#8a6a40', '#4a3420'], frame: '#a88a5a' },
    graveyard: { ga: 1, kind: 'spirit', cols: ['#b0fff0', '#5ad0b0', '#e0fff8'], add: true, n: 10,
      acc: '#4ac8a0', hot: '#c8fff0', dark: '#04120e', bar: ['#b0fff0', '#5ad0b0', '#2a8a7a', '#144a44'], frame: '#5aa898' },
    blight: { ga: 1, kind: 'fly', cols: ['#14140a', '#2e2e18', '#c8e05a'], add: false, n: 16,
      acc: '#98b030', hot: '#e8f8a0', dark: '#0c1004', bar: ['#d8f07a', '#a8c03a', '#6a7a20', '#343c10'], frame: '#8a9a3a' },
    shore: { ga: 1, kind: 'spray', cols: ['#c8ecff', '#8ac8f0', '#ffffff'], add: true, n: 14,
      acc: '#4a98d0', hot: '#d8f4ff', dark: '#040c18', bar: ['#a8e0ff', '#5aa8e0', '#2a6aa8', '#143a64'], frame: '#5a8ab0' },
    field: { ga: 1, kind: 'ember', cols: ['#ff9a6a', '#ffd08a', '#d06a4a'], add: true, n: 12,
      acc: '#c8603a', hot: '#ffd0a8', dark: '#160604', bar: ['#ffa87a', '#d06a4a', '#9a3a24', '#5a1a10'], frame: '#b07a5a' },
    pass: { ga: 1, kind: 'snow', cols: ['#ffffff', '#e0f4ff', '#a8d8f8'], add: false, n: 18,
      acc: '#7ab8e8', hot: '#e8f8ff', dark: '#060c16', bar: ['#e8f8ff', '#8ac8f0', '#4a8ac0', '#24486a'], frame: '#8ab0c8' },
    desert: { ga: 1, kind: 'dust', cols: ['#f0d8a0', '#d8b070', '#fff0c8'], add: false, n: 16,
      acc: '#d89850', hot: '#fff0c0', dark: '#180c04', bar: ['#ffe0a0', '#e0a060', '#a06a30', '#5a3818'], frame: '#c8a060' },
    lair: { ga: 1, kind: 'ember', cols: ['#ffd34a', '#ff8a32', '#ff5a1e', '#fff0a0'], add: true, n: 16,
      acc: '#f07a28', hot: '#fff0a0', dark: '#180602', bar: ['#ffd070', '#ff8a32', '#c84a14', '#7a2008'], frame: '#d8a040' },
    spire: { ga: 1, kind: 'star', cols: ['#ffffff', '#ecdcff', '#c8a0ff'], add: true, n: 14,
      acc: '#9060f0', hot: '#f0e4ff', dark: '#0a0418', bar: ['#e0c8ff', '#a070ff', '#6a3ac8', '#3a1a7a'], frame: '#9a7ad8' },
    hell: { ga: 1, kind: 'ember', cols: ['#ffd34a', '#ff7a2a', '#ff3a1e'], add: true, n: 18,
      acc: '#f0401a', hot: '#ffd08a', dark: '#200402', bar: ['#ffb04a', '#ff5a1e', '#c81e0e', '#6a0a06'], frame: '#d85a2a' },
  };
  const TAU = Math.PI * 2;
  const hash = (v) => { const s = Math.sin(v * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const qa = (a) => Math.ceil(clamp(a, 0, 1) * 4) / 4;          // Alpha in festen Stufen (wie stepA)

  // Mitte des Bosses (Einheiten), Radius seiner Erscheinung und Breite des Bodenschattens (0 = eigener oder keiner)
  function bossCore(b) {
    const dd = b.dead ? b.dieT * b.dieT : 0;
    switch (b.id) {
      case 'ruins': {
        const sink = dd * 34 + (b.sink || 0);
        return { x: b.x, y: G - 210 + (1 - b.introK) * 440 + sink, r: 170, sw: b.dead ? 0 : 170 * b.introK };
      }
      case 'forest': return { x: b.x, y: b.y, r: 100, sw: b.ground && !b.dead ? 120 : 0 };
      case 'swamp': { const m = b.main || { x: 960, y: HYDRA.idleY }; return { x: m.x, y: m.y + 40, r: 120, sw: 0 }; }
      case 'cave': return { x: b.x, y: G - 110 + Math.min(60, dd * 12), r: 110, sw: b.dead ? 0 : 64 };
      case 'graveyard': return { x: b.x, y: G - 110, r: 110, sw: b.dead ? 0 : 56 };
      case 'blight': {
        const k = (b.kings && b.kings.find((q) => q.alive !== false)) || (b.kings && b.kings[0]);
        return { x: k ? k.x : b.x, y: G - RATKING.h * (k ? k.k || 1 : 1) * 0.5, r: 100, sw: 0, kings: true };
      }
      case 'shore': return { x: b.x, y: G - 130, r: 120, sw: b.dead ? 0 : 66 };
      case 'field': return { x: b.x, y: G - ULG.base - 120 + ugSink(b), r: 170, sw: 0 };   // der Leib steht hinter dem Feld
      case 'pass': return { x: b.x, y: G - 150, r: 140, sw: b.dead ? 0 : 84 };
      case 'desert': return { x: b.x, y: G - MAW.h * (b.rise || 0) * 0.5, r: 120, sw: 0 };
      case 'lair': return { x: b.hx === undefined ? b.x - 130 : b.hx, y: b.hy === undefined ? G - 180 : b.hy, r: 150, sw: 0 };
      case 'spire': return { x: b.x, y: mkY(b) - MALA.h * 0.5, r: 120, sw: 0 };
      case 'hell':
        if (b.form === 'colossus') return { x: 960, y: baalHeartY(b) + dd * 26, r: 240, sw: 0 };
        if (b.form === 'throne') return { x: 960, y: G - 190, r: 170, sw: 0 };
        return { x: b.x, y: (b.y || G) - BAAL.h * 0.5, r: 120, sw: b.dead ? 0 : 62 };
    }
    return { x: b.x || 960, y: G - 120, r: 120, sw: 0 };
  }

  // Gegenwart des Bosses 0…1: wächst im Auftritt, verlischt im Todeskampf (Arena-Licht, Aura)
  function lightK(b) {
    let k = b.introK;
    if (b.dead) k *= clamp(1 - b.dieT / (b.D.dieT || BOSS.dieT), 0, 1);
    return k;
  }

  function auraShadow(c, b, core) {
    const k = b.introK;
    if (k <= 0) return;
    c.save();
    c.globalAlpha = qa(0.42 * k);
    if (core.kings) {
      for (const q of b.kings || []) if (q.alive !== false && !q.dead) H.pixEllipse(c, q.x, G + 2, 62 * (q.k || 1), 6, '#000000');
    } else if (core.sw > 4) H.pixEllipse(c, core.x, G + 2, core.sw, 7, '#000000');
    c.restore();
  }

  // Partikel: allein aus Zeit und Index berechnet (kein Zustand, keine Zufallszahlen der Logik)
  function auraParticles(c, b, t, core, look, k) {
    const p2 = b.phase > 0;
    const kind = b.dead ? 'ember' : look.kind;
    const n = Math.round(look.n * (p2 ? 1.6 : 1) * (b.dead ? 1.4 : 1) * k);
    const R = core.r;
    c.save();
    if (look.add || b.dead) c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const h1 = hash(i * 3.1 + 0.7), h2 = hash(i * 7.7 + 1.3), h3 = hash(i * 1.9 + 5.1);
      const sp = (0.16 + h2 * 0.24) * (b.dead ? 2.2 : p2 ? 1.3 : 1);
      const u = (t * sp + h1) % 1;
      let fade = Math.sin(u * Math.PI), x, y, s = h3 > 0.72 ? 4 : 2;
      switch (kind) {
        case 'ember':
          x = core.x + (h1 * 2 - 1) * R * 1.1 + Math.sin(t * 2 + i) * 10;
          y = core.y + R * 0.6 - u * R * 2.4;
          break;
        case 'spirit':
          x = core.x + (h1 * 2 - 1) * R + Math.sin(t * 1.3 + i * 2) * 24;
          y = core.y + R * 0.5 - u * R * 2;
          s = 4;
          break;
        case 'spore':
          x = core.x + (h1 * 2 - 1) * R * 1.6 + Math.sin(t * 0.8 + i) * 30;
          y = core.y - R * 0.3 + Math.sin(t * 0.6 + i * 1.7) * R * 0.7 + u * 40;
          break;
        case 'bubble':
          x = core.x + (h1 * 2 - 1) * R * 2.6;
          y = G - 4 - u * 70;
          break;
        case 'fly': {
          const a = t * (2 + h2 * 3) + i;
          x = core.x + Math.cos(a) * R * (0.6 + h1 * 0.7);
          y = core.y - 20 + Math.sin(a * 1.3) * R * 0.55;
          fade = 1; s = 2;
          break;
        }
        case 'dust':
          x = core.x + (((h1 + u * 0.7) % 1) * 2 - 1) * R * 1.9;
          y = G - 8 - h3 * R * 1.3 + u * 24;
          break;
        case 'snow':
          x = core.x + (h1 * 2 - 1) * R * 2.2 - u * 70;
          y = core.y - R * 1.3 + u * R * 2.6;
          break;
        case 'spray':
          x = core.x + (h1 * 2 - 1) * R * 1.5 + u * 20;
          y = G - Math.sin(u * Math.PI) * R * 0.9 * (0.4 + h2);
          break;
        case 'star': {
          const a = h1 * TAU + t * (0.3 + h2 * 0.4) * (i % 2 ? 1 : -1), rr = R * (0.7 + h3 * 0.8);
          x = core.x + Math.cos(a) * rr;
          y = core.y + Math.sin(a) * rr * 0.6;
          fade = 0.5 + 0.5 * Math.sin(t * 6 + i * 3);
          break;
        }
      }
      const a = qa(fade * k * (look.add || b.dead ? 0.9 : 0.75));
      if (a <= 0) continue;
      c.globalAlpha = a;
      const col = b.dead ? (i % 3 ? look.hot : look.cols[0]) : look.cols[i % look.cols.length];
      if (kind === 'star' && s === 4) {           // Funkelstern: Kreuz
        box(c, x - 2, y, 6, 2, col); box(c, x, y - 2, 2, 6, col);
      } else box(c, x, y, s, s, col);
    }
    c.restore();
  }

  // Lichtstrahlen aus dem Körper im Todeskampf
  function deathRays(c, b, t, core, look) {
    const D = b.D.dieT || BOSS.dieT, q = clamp(b.dieT / D, 0, 1);
    const a = Math.min(1, q * 2.5) * (1 - q);
    if (a <= 0.03) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = look.hot;
    for (let j = 0; j < 9; j++) {
      const ang = (j * TAU) / 9 + t * 0.35 + Math.sin(j * 2.3) * 0.3;
      const len = core.r * (1.2 + 2.4 * q) * (0.7 + 0.3 * Math.sin(j * 1.7 + t * 3));
      const w = 0.05 + 0.03 * Math.sin(j * 4.1);
      c.globalAlpha = qa(a * 0.4);
      c.beginPath();
      c.moveTo(core.x, core.y);
      c.lineTo(core.x + Math.cos(ang - w) * len, core.y + Math.sin(ang - w) * len);
      c.lineTo(core.x + Math.cos(ang + w) * len, core.y + Math.sin(ang + w) * len);
      c.closePath();
      c.fill();
    }
    c.restore();
    const gr = core.r * 3.2 * (0.6 + q);
    glow(c, H.auraGlow(b.id), core.x, core.y, gr, gr, Math.min(1, a * 1.4));
  }

  // Phasenwechsel: Lichtstoß und zwei Ringe, die vom Boss aus über die Arena laufen
  function phaseBurst(c, b, t, core, look) {
    if (b.mode !== 'phase') return;
    const p = clamp(1 - b.t / BOSS.phaseT, 0, 1);
    const q = Math.min(1, p / 0.5), e = 1 - Math.pow(1 - q, 3);
    if (q < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = look.hot;
      for (const [r0, lw, k] of [[1, 8, 0.8], [0.62, 4, 0.5]]) {
        c.globalAlpha = qa((1 - q) * k);
        c.lineWidth = lw;
        c.beginPath();
        c.ellipse(core.x, core.y, Math.max(1, (core.r * 0.5 + e * 620) * r0), Math.max(1, (core.r * 0.4 + e * 360) * r0), 0, 0, TAU);
        c.stroke();
      }
      c.restore();
    }
    const gr = core.r * 4 * (0.6 + e);
    glow(c, H.auraGlow(b.id), core.x, core.y, gr, gr, Math.min(1, (1 - p) * 1.2));
  }

  // layer 'back': Schein hinter dem Boss und Bodenschatten; 'front': Partikel, Phasenwechsel, Todeskampf
  function aura(c, b, t, layer) {
    const look = LOOK[b.id];
    if (!look) return;
    const core = bossCore(b), k = lightK(b);
    if (layer === 'back') {
      if (!b.dead) auraShadow(c, b, core);
      if (k > 0.02) {
        const p2 = b.phase > 0;
        const a = (0.5 + (p2 ? 0.3 : 0) + 0.12 * Math.sin(t * (p2 ? 3.4 : 1.6))) * look.ga * k;
        glow(c, H.auraGlow(b.id), core.x, core.y, core.r * 3.4, core.r * 2.8, a);
      }
      return;
    }
    if (k > 0.02 || b.dead) auraParticles(c, b, t, core, look, b.dead ? Math.max(k, 0.6) : k);
    phaseBurst(c, b, t, core, look);
    if (b.dead) deathRays(c, b, t, core, look);
  }

  /* ---------------- Verteiler ---------------- */
  const ART = {
    ruins: { body: goetzeBody, front: goetzeFront, sprite: goetzeSprite, portrait: goetzePortrait },
    forest: { body: queenBody, back: queenBack, front: queenFront, sprite: queenSprite, portrait: queenPortrait, crest: queenCrest },
    swamp: { body: hydraBody, back: hydraBack, front: hydraFront, sprite: hydraSprite, portrait: hydraPortrait, crest: hydraCrest },
    cave: { body: vharogBody, front: vharogFront, sprite: vharogSprite, portrait: vharogPortrait, crest: vharogCrest },
    graveyard: { body: azhulBody, back: azhulBack, front: azhulFront, sprite: azhulSprite, portrait: azhulPortrait, crest: azhulCrest },
    blight: { body: ratKingBody, front: ratKingFront, sprite: ratKingSprite, portrait: ratKingPortrait, crest: ratKingCrest },
    shore: { body: draugBody, back: draugBack, front: draugFront, sprite: draugSprite, portrait: draugPortrait, crest: draugCrest },
    field: { body: ulgBody, back: ulgBack, front: ulgFront, deepOver: ulgDeepOver },
    pass: { body: hrimBody, back: hrimBack, front: hrimFront, sprite: hrimSprite, portrait: hrimPortrait },
    desert: { body: mawBody, back: mawBack, front: mawFront, sprite: mawSprite, portrait: mawPortrait },
    lair: { body: igBody, back: igBack, front: igFront, sprite: igSprite, portrait: igPortrait },
    spire: { body: mkBody, back: mkBack, front: mkFront, sprite: mkSprite, portrait: mkPortrait },
    hell: { body: baalBody, front: baalFront, sprite: baalSprite, under: baalUnder, over: baalOver, portrait: baalPortrait },
  };

  /* ---------------- Geschosse ---------------- */
  function shot(c, s, t) {
    const x = s.x, y = s.y;
    switch (s.kind) {
      case 'skull':
        glow(c, L().fireGlow, x, y, 70, 70, 0.8 + 0.2 * Math.sin(t * 25));
        c.save(); c.globalCompositeOperation = 'lighter';
        H.flame(c, x - Math.sign(s.vx || 1) * 8, y - 6, 10, 26, Math.sin(t * 20) * 3, 'rgba(255,120,40,0.7)');
        c.restore();
        skull(c, snap(x), snap(y), s.r, s.mode === 'roll' ? s.spin * 0.3 : s.spin * 0.1, t);
        if (s.mode === 'back') glow(c, L().bountyAura, x, y, 80, 80, 1);
        break;
      case 'spike':
        c.save(); c.translate(snap(x), snap(y)); c.rotate(s.spin * 0.3);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          poly(c, '#c8ccd8', [Math.cos(a - 0.25) * 12, Math.sin(a - 0.25) * 12, Math.cos(a) * 24, Math.sin(a) * 24, Math.cos(a + 0.25) * 12, Math.sin(a + 0.25) * 12]);
        }
        oval(c, '#2a2830', 0, 0, 14, 14); oval(c, '#5a5868', -4, -4, 6, 6);
        c.restore();
        break;
      case 'orb': {
        const k = 0.8 + 0.2 * Math.sin(t * 30);
        glow(c, L().fireGlow, x, y, 110 * k, 110 * k, 1);
        pixEllipse(c, x, y, 15, 15, '#a01a0a');
        pixEllipse(c, x, y, 12, 12, '#ff5a1e');
        pixEllipse(c, x - 2, y - 2, 8, 8, '#ffa030');
        pixEllipse(c, x - 3, y - 3, 3, 3, '#ffffff');
        if (s.mode === 'back') glow(c, L().bountyAura, x, y, 90, 90, 1);
        break;
      }
      case 'venom':
        glow(c, L().venomGlow, x, y, 60, 60);
        pixEllipse(c, x, y, 10, 10, '#3a6a1a');
        pixEllipse(c, x, y, 7, 7, '#7ac83a');
        pixEllipse(c, x - 2, y - 2, 3, 3, '#c8ff7a');
        if (s.tx !== undefined) {   // Zielmarke
          const mc = Math.floor(t * 10) % 2 ? '#b8ff7a' : '#5a9a2a';
          box(c, s.tx - 18, G - 2, 8, 2, mc); box(c, s.tx + 10, G - 2, 8, 2, mc); box(c, s.tx - 2, G - 4, 4, 4, mc);
        }
        break;
      case 'web':
        pixEllipse(c, x, y, 12, 12, '#6a6a7a');
        pixEllipse(c, x, y, 9, 9, '#e8e8f0');
        box(c, x - 1, y - 14, 2, 28, '#ffffff'); box(c, x - 14, y - 1, 28, 2, '#ffffff');
        break;
      case 'egg':
        pixEllipse(c, x, y, 14, 16, '#c8c0a8');
        pixEllipse(c, x + 3, y - 4, 6, 6, '#e8e0c8');
        break;
      case 'cannonball': {  // Kanonenkugel vom Wrack: schwarze Eisenkugel mit Rauchschweif, Zielmarke am Boden
        if (s.t < 0) break;
        c.save(); c.globalAlpha *= 0.5;
        pixEllipse(c, x - (s.vx || 0) * 0.03, y + 4, 8, 6, '#5a5060');
        c.restore();
        if (Sprites.has('draugmaranchor', 'ball')) H.drawSpriteAt(c, Sprites.get('draugmaranchor', 'ball', {}), x, y + 12);
        else { pixEllipse(c, x, y, 12, 12, '#06080a'); pixEllipse(c, x, y, 10, 10, '#2a2a30'); pixEllipse(c, x - 3, y - 3, 3, 3, '#6a6a72'); }
        if (s.tx !== undefined) {
          const mc = Math.floor(t * 10) % 2 ? '#ffd0a0' : '#c86a3a';
          outlineRing(c, s.tx, G, DRAUG.blastR, mc, null, !!(Math.floor(t * 10) % 2));
          box(c, s.tx - 2, G - 4, 4, 4, mc);
        }
        break;
      }
      case 'arcane': {      // Malakars weiße Arkankugel: blitzt auf, sobald sie in Reichweite des Hiebs kommt
        const p = g.player, near = s.mode === 'fly' && Math.abs(s.x - p.x) < 150 && Math.sign(p.x - s.x) === Math.sign(s.vx);
        const k = near ? 1.4 : 1;
        glow(c, L().arcaneGlow, x, y, 90 * k, 90 * k, near ? 0.8 + 0.2 * Math.sin(t * Math.PI * 6) : 0.75);   // weicher Puls (3 Hz) statt Flackern
        if (Sprites.has('malakarorb', 'white')) H.drawSpriteAt(c, Sprites.get('malakarorb', near ? 'flash' : 'white', {}), x, y + 13);
        else { pixEllipse(c, x, y, 13, 13, '#3a1a7a'); pixEllipse(c, x, y, 11, 11, '#e8e0ff'); pixEllipse(c, x - 3, y - 3, 5, 5, '#ffffff'); }
        if (s.rally > 0 && s.mode !== 'hold') {   // Ballwechsel: Spur hinter der Kugel (nicht, solange Malakar sie hält)
          c.save(); c.globalCompositeOperation = 'lighter';
          for (let i = 1; i < 5; i++) box(c, snap(x - Math.sign(s.vx) * i * 12) - 3, snap(y) - 3, 6, 6, `rgba(220,200,255,${0.5 - i * 0.1})`);
          c.restore();
        }
        break;
      }
      case 'voidorb': {     // violette Kugel (Salve, Echo): auf Kopfhöhe – ducken
        glow(c, L().arcaneGlow, x, y, 70, 70, 0.6);
        if (Sprites.has('malakarorb', 'violet')) H.drawSpriteAt(c, Sprites.get('malakarorb', 'violet', {}), x, y + 13);
        else { pixEllipse(c, x, y, 12, 12, '#1a0a3a'); pixEllipse(c, x, y, 10, 10, '#8a4ad8'); pixEllipse(c, x - 3, y - 3, 4, 4, '#e0c8ff'); }
        break;
      }
      case 'mawstone': {    // Steinspucke des Dünenschlunds: ein Brocken im Bogen, Zielmarke am Boden
        pixEllipse(c, x, y, 12, 11, '#2a1e14');
        pixEllipse(c, x, y, 10, 9, '#8a6a44');
        pixEllipse(c, x - 3, y - 3, 4, 3, '#c8a878');
        if (s.tx !== undefined) {
          const mc = Math.floor(t * 10) % 2 ? '#e0c090' : '#a87a4a';
          box(c, s.tx - 18, G - 2, 8, 2, mc); box(c, s.tx + 10, G - 2, 8, 2, mc); box(c, s.tx - 2, G - 4, 4, 4, mc);
        }
        break;
      }
      case 'anchorecho': {  // Echo Draugmars: ein geisterhafter Anker auf Kopfhöhe
        glow(c, L().seaGlow, x, y, 110, 70, 0.8);
        c.save(); c.globalAlpha *= 0.8;
        if (Sprites.has('draugmaranchor', 'anchor')) H.drawSpriteAt(c, Sprites.get('draugmaranchor', 'anchor', { flip: s.vx < 0, pal: 'hot' }), x, y + 60);
        else draugAnchorShape(c, x, y, 1.2, true);
        c.restore();
        break;
      }
      case 'boulder':       // Felsbrocken Ignareths: liegend tretbar, glühend (Phase 2) nicht; zurückgetreten mit Leuchtspur
        if (s.hot > 0) glow(c, L().fireGlow, x, y, 80, 60, 0.4 + 0.5 * s.hot / IGNA.hotT);
        if (s.mode === 'back') glow(c, L().bountyAura, x, y, 90, 90, 1);
        igRock(c, x, y, s.mode === 'back' ? s.spin * 0.3 : s.spin || 0, (s.hot || 0) / IGNA.hotT);
        if (s.mode === 'rest' && !(s.hot > 0) && Math.floor(t * 3) % 3 === 0) box(c, snap(x) - 2, snap(y - s.r) - 14, 4, 6, '#ffd34a');   // tretbar: kurzes Funkeln
        break;
      case 'carcass': {     // Kadaver (Ulgroth): der Gefallene liegt auf der Seite, tretbar; vor dem Aufstehen blinkt er
        const wk = s.mode === 'rest' && s.riseT < ULG.riseWarn ? 1 - s.riseT / ULG.riseWarn : 0;
        const wh = wk > 0 && Math.floor(t * (5 + wk * 9)) % 2 === 0;
        const sp = Sprites.get(s.type, 'stagger', wh ? { white: true, flip: s.flip } : { pal: 'ash', flip: s.flip });
        const half = s.big ? 30 : 16;        // halbe Körperhöhe in Bildpixeln: um diesen Punkt liegt er gedreht
        const lie = (ULG.lie[s.type] || [0, 0])[s.flip ? 1 : 0];   // gedreht ragt er sonst unter die Bodenlinie
        if (wk > 0) glow(c, L().fireGlow, x, G - 14, 90, 50, 0.3 + 0.4 * wk);
        if (sp) H.drawSpriteXf(c, sp, x, G - (s.big ? 26 : 16) - lie, s.flip ? -Math.PI / 2 : Math.PI / 2, 1, sp.ax, sp.ay - half);
        else { pixEllipse(c, x, G - 10, s.r + 8, 10, wh ? '#ffffff' : '#5a463a'); pixEllipse(c, x + (s.flip ? -1 : 1) * (s.r + 6), G - 12, 6, 6, wh ? '#ffffff' : '#c8b89a'); }
        if (s.mode === 'rest' && Math.floor(t * 3) % 3 === 0) box(c, snap(x) - 2, G - (s.big ? 62 : 46) - lie, 4, 6, '#ffd34a');   // tretbar: kurzes Funkeln
        break;
      }
      case 'fireball': {    // Feuerball Ignareths: im Bogen, Warnkreis am Einschlag
        if (s.tx !== undefined) {
          const mc = Math.floor(t * 10) % 2 ? '#ffd0a0' : '#ff7a2a';
          outlineRing(c, s.tx, G, IGNA.lobR, mc, null, !!(Math.floor(t * 10) % 2));
        }
        glow(c, L().fireGlow, x, y, 90, 90, 0.9);
        c.save(); c.globalCompositeOperation = 'lighter';
        H.flame(c, x - (s.vx || 0) * 0.02, y - (s.vy || 0) * 0.02, 11, 30, -(s.vx || 0) * 0.02, 'rgba(255,140,40,0.7)');
        c.restore();
        pixEllipse(c, x, y, 13, 13, '#a01a0a');
        pixEllipse(c, x, y, 10, 10, '#ff7a2a');
        pixEllipse(c, x - 2, y - 2, 5, 5, '#ffe080');
        break;
      }
      case 'sickle': {      // Blutsichel des Götzen: Mondsichel aus Blut, Wölbung in Flugrichtung, mit Schweif
        const dir = s.vx < 0 ? -1 : 1;
        glow(c, L().redAura, x, y, 110, 60, 0.9);
        for (let i = 3; i >= 0; i--) {
          c.save(); c.globalAlpha *= i ? 0.18 * (4 - i) : 1;
          sickleShape(c, x - dir * i * 16, y, dir, 1, t);
          c.restore();
        }
        break;
      }
    }
  }
  // Mondsichel: äußerer Bogen (rx, ry), innen ausgeschnitten; dir = Flugrichtung
  function sickleShape(c, x, y, dir, k, t) {
    const crescent = (col, rx, ry, cut) => {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + Math.PI * i / 10; pts.push(x + dir * Math.cos(a) * rx, y + Math.sin(a) * ry); }
      for (let i = 10; i >= 0; i--) { const a = -Math.PI / 2 + Math.PI * i / 10; pts.push(x - dir * cut + dir * Math.cos(a) * rx * 0.7, y + Math.sin(a) * ry * 0.86); }
      poly(c, col, pts);
    };
    crescent('#5a0808', 22 * k, 17 * k, 2);
    crescent('#c8180e', 19 * k, 15 * k, 3);
    crescent(Math.floor(t * 20) % 2 ? '#ff6a4a' : '#ff9a7a', 13 * k, 11 * k, 2);
  }

  /* ---------------- Gefahren ---------------- */
  function hazard(c, h, t, warnOnly) {
    const blink = Math.floor(t * 12) % 2;
    switch (h.kind) {
      case 'echo': {        // Echo (Entfesselt): geisterhafter Warnkreis in der Farbe des Herkunftsbosses
        const q = clamp(h.t / BOSS_WAKE.echoWarn, 0, 1);
        outlineRing(c, h.x, G, 50, ECHO_COL[h.echo] || '#ffffff', q, !!blink || q > 0.7);
        break;
      }
      case 'ghosthand': {   // Grabesstoß / Echo Azhuls: Warnkreis, dann krallen Geisterhände aus dem Boden
        if (h.t < 0) break;
        const q = clamp(h.t / h.warn, 0, 1);
        if (!h.done) { outlineRing(c, h.x, G, 32, '#8affd8', q, !!blink || q > 0.7); break; }
        if (warnOnly) break;
        const k = clamp((h.t - h.warn) / 0.25, 0, 1) * clamp((h.warn + 0.6 - h.t) / 0.25, 0, 1);
        glow(c, L().spiritGlow, h.x, G - 30, 120, 90, 0.8 * k);
        for (const [dx, a] of [[-14, -0.3], [0, 0], [14, 0.3]]) {
          const hx = h.x + dx, top = G - 46 * k;
          limb(c, '#4ac0b0', 6, [hx, G, hx + a * 20, top]);
          for (let f = -1; f <= 1; f++) limb(c, '#c8fff0', 2, [hx + a * 20, top, hx + a * 20 + f * 5, top - 8 * k]);
        }
        break;
      }
      case 'corpsethrow': { // Wurf Ulgroths (und sein Echo): ein Gefallener wächst aus der Tiefe heran (Mode-7-Zoom in festen Stufen)
        if (h.t < 0) break;
        const q = clamp(h.t / h.warn, 0, 1);
        c.save(); c.globalAlpha = 0.2 + 0.45 * q;
        pixEllipse(c, h.x, G + 2, 8 + 28 * q, 3 + 4 * q, '#000000');
        c.restore();
        if (q > 0.08) outlineRing(c, h.x, G, ULG.landR + 8, h.echo ? ECHO_COL.field : '#ffb35a', q, !!blink || q > 0.7);
        if (warnOnly) break;
        const x = mix(h.fx, h.x, q), y = mix(h.fy, G - 30, q) - Math.sin(q * Math.PI) * 150;
        const sc = Math.max(2, Math.round((0.1 + 0.9 * q * q) * 8)) / 8;                  // Größe in Achteln (mindestens ein Viertel)
        const rot = Math.round(h.spin * h.t / (Math.PI / 8)) * (Math.PI / 8);             // 16 Drehstufen
        const sp = Sprites.get(h.type, 'stagger', h.echo ? { pal: 'ash' } : {});
        // Glutschweif: vor dem dunklen Berg bliebe der kleine Körper sonst unsichtbar
        for (let i = 1; i <= 4; i++) {
          const qq = Math.max(0, q - i * 0.05), sz = snap(4 + 10 * sc - i * 2);
          if (sz >= 2) pixEllipse(c, mix(h.fx, h.x, qq), mix(h.fy, G - 30, qq) - Math.sin(qq * Math.PI) * 150, sz, sz, i % 2 ? '#ff9a3a' : '#c84a1a');
        }
        glow(c, L().rustGlow, x, y, 70 + 110 * sc, 60 + 90 * sc, 0.75);
        c.save(); if (h.echo) c.globalAlpha *= 0.75;
        if (sp) H.drawSpriteXf(c, sp, x, y, rot, sc, sp.ax, sp.ay - (h.type === 'wardrummer' ? 30 : 16));
        else pixEllipse(c, x, y, 22 * sc, 14 * sc, '#6a4a3a');
        c.restore();
        break;
      }
      case 'ulgfist': {     // Faust Ulgroths: steigt hinter dem Horizont auf, rast heran und schlägt ein
        const q = clamp(h.t / h.warn, 0, 1);
        if (!h.done) {
          c.save(); c.globalAlpha = 0.2 + 0.5 * q;
          pixEllipse(c, h.x, G + 2, 20 + (ULG.fistR - 12) * q, 4 + 6 * q, '#000000');
          c.restore();
          if (q > 0.05) outlineRing(c, h.x, G, ULG.fistR, '#ff6a4a', q, !!blink || q > 0.7);
        }
        if (warnOnly) break;
        const e = h.done ? 1 : q * q * q;             // spät und schnell
        const fx = mix(h.sx, h.x, h.done ? 1 : q), fy = h.done ? G : mix(h.sy, G, e) - Math.sin(q * Math.PI) * 90 * (1 - e);
        const sc = h.done ? 1 : Math.max(2, Math.round((0.14 + 0.86 * e) * 10)) / 10;   // Größe in Zehnteln
        // Arm: Kette aus Klumpen vom Ansatz hinter dem Horizont bis zur Faust
        for (let i = 0; i < 8; i++) {
          const k = i / 8, r = (12 + 34 * k) * Math.max(0.35, sc);
          pixEllipse(c, mix(h.sx, fx, k), mix(h.sy, fy - 70 * sc, k), r + 4, r * 0.8 + 4, UG.dk);
          pixEllipse(c, mix(h.sx, fx, k), mix(h.sy, fy - 70 * sc, k), r, r * 0.8, i % 2 ? UG.base : UG.md);
        }
        H.drawSpriteXf(c, ugFist(), fx, fy, 0, sc);
        break;
      }
      case 'soulfire': {    // Seelenfeuer: steigt vom Scheiterhaufen auf und schrumpft in die Tiefe, bis es in den Berg fährt
        if (warnOnly) break;
        const q = clamp(h.t / h.dur, 0, 1), e = q * q;
        const x = mix(h.x, h.tx, e), y = mix(G - 90, h.ty, e) - Math.sin(q * Math.PI) * 60;
        const sz = Math.max(4, snap(mix(26, 8, q)));
        glow(c, L().fireGlow, x, y, sz * 7, sz * 6, 0.95);
        for (let i = 1; i <= 3; i++) {
          const qq = Math.max(0, q - i * 0.07), ee = qq * qq;
          pixEllipse(c, mix(h.x, h.tx, ee), mix(G - 90, h.ty, ee) - Math.sin(qq * Math.PI) * 60, sz * (0.5 - i * 0.1), sz * (0.5 - i * 0.1), '#ff7a2a');
        }
        pixEllipse(c, x, y, sz * 0.6, sz * 0.6, '#ff9a3a');
        pixEllipse(c, x, y, sz * 0.36, sz * 0.36, '#fff6c0');
        break;
      }
      case 'firesweep': {   // Flammenwalze Ignareths: eine Feuerwand am Boden, dahinter glimmt eine kurze Spur
        if (warnOnly || h.delay > 0) break;
        const fade = h.stop === undefined ? 1 : clamp(1 - h.stop / 0.45, 0, 1);
        const W = IGNA.sweepW, Hh = IGNA.sweepH;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= fade;
        glow(c, L().fireGlow, h.x, G - Hh / 2, 180, 130, 0.9);
        for (let i = 0; i < 5; i++) {
          const fx = h.x - W / 2 + 7 + i * (W - 14) / 4, mid = 1 - Math.abs(i - 2) / 3;
          H.flame(c, fx, G, 12 + mid * 6, Hh * (0.7 + mid * 0.5) + Math.sin(t * 18 + i * 1.3) * 10, h.dir * 6 + Math.sin(t * 12 + i) * 4, i % 2 ? 'rgba(255,140,40,0.75)' : 'rgba(255,210,90,0.6)');
        }
        if (h.stop === undefined) for (let i = 1; i < 6; i++) H.flame(c, h.x - h.dir * (W / 2 + i * 22), G, 8, 22 - i * 3 + Math.sin(t * 14 + i) * 4, 0, `rgba(255,120,40,${0.55 - i * 0.08})`);
        c.restore();
        break;
      }
      case 'emberfloor': {  // Nachglut: niedrige Flammen am Boden
        if (warnOnly) break;
        const a = clamp((h.life - h.t) / 0.5, 0, 1);
        c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < Math.round(h.w / 30); i++) H.flame(c, h.x - h.w / 2 + 15 + i * 30, G, 9, 24 + Math.sin(t * 14 + i * 1.7) * 8, Math.sin(t * 9 + i) * 3, 'rgba(255,120,40,0.6)');
        c.restore();
        break;
      }
      case 'starfall': {    // Sternenfall: Warnkreis, darüber fällt ein Stern
        if (h.t < 0) break;
        const q = clamp(h.t / h.warn, 0, 1);
        if (!h.done) {
          outlineRing(c, h.x, G, 34, '#c8b0ff', q, !!blink || q > 0.7);
          if (warnOnly) break;
          const y = lerp(G - 520, G - 20, q * q);
          glow(c, L().arcaneGlow, h.x, y, 60, 60, 0.9);
          box(c, snap(h.x) - 4, snap(y) - 4, 8, 8, '#ffffff'); box(c, snap(h.x) - 1, snap(y) - 22, 2, 18, '#c8b0ff');
          break;
        }
        if (warnOnly) break;
        glow(c, L().arcaneGlow, h.x, G - 30, 120, 90, clamp(1 - (h.t - h.warn) / 0.5, 0, 1));
        break;
      }
      case 'icespear': {    // Eisspeer: Warnkreis, dann sticht ein Speer aus dem Boden
        if (h.t < 0) break;
        const q = clamp(h.t / h.warn, 0, 1);
        if (!h.done) { outlineRing(c, h.x, G, 30, '#a8dcff', q, !!blink || q > 0.7); break; }
        if (warnOnly) break;
        const k = clamp((h.t - h.warn) / 0.12, 0, 1) * clamp((h.warn + 0.7 - h.t) / 0.3, 0, 1);
        glow(c, L().frostGlow, h.x, G - 50, 90, 130, 0.8 * k);
        poly(c, '#4a8ac0', [h.x - 14, G, h.x + 14, G, h.x + 2, G - 120 * k]);
        poly(c, '#c8ecff', [h.x - 6, G, h.x + 8, G, h.x + 2, G - 112 * k]);
        poly(c, '#4a8ac0', [h.x - 26, G, h.x - 14, G, h.x - 22, G - 50 * k]);
        poly(c, '#4a8ac0', [h.x + 14, G, h.x + 26, G, h.x + 20, G - 60 * k]);
        break;
      }
      case 'frostbreath': { // Frostatem: Warnband vor dem Jarl, dann eisiger Nebel im Kegel
        const x0 = h.dir > 0 ? h.x : h.x - HRIM.breathR, w = HRIM.breathR;
        if (h.t < h.warn) {
          const q = clamp(h.t / h.warn, 0, 1);
          c.save(); c.globalAlpha = blink ? 0.24 : 0.14;
          box(c, x0, G - 190, w, 190, '#a8dcff');
          c.restore();
          box(c, x0, G - 192, w, 2, '#a8dcff');
          if (q > 0.02) { c.save(); c.globalAlpha = 0.3; box(c, h.dir > 0 ? x0 : x0 + w * (1 - q), G - 190, w * q, 190, '#a8dcff'); c.restore(); }
          break;
        }
        if (warnOnly) break;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2;
        box(c, x0, G - 190, w, 190, '#c8ecff');
        c.restore();
        break;
      }
      case 'sandjet': {     // Sandfontäne: Warnkreis, dann schießt eine Säule aus dem Boden
        if (h.t < 0) break;
        const q = clamp(h.t / h.warn, 0, 1);
        if (!h.done) { outlineRing(c, h.x, G, 32, '#e0c090', q, !!blink || q > 0.7); break; }
        if (warnOnly) break;
        const k = clamp((h.t - h.warn) / 0.1, 0, 1) * clamp((h.warn + 0.6 - h.t) / 0.3, 0, 1);
        for (let i = 0; i < 8; i++) box(c, snap(h.x - 14 + (i % 4) * 7 + Math.sin(t * 30 + i) * 2), snap(G - 150 * k + i * 16), 8, 18, i % 2 ? '#c8a070' : '#a88050');
        break;
      }
      case 'sandpit': {     // Sandstrudel (Echo): Warnkreis, dann dreht sich der Sand zur Mitte
        const q = clamp(h.t / h.warn, 0, 1);
        if (h.t < h.warn) { outlineRing(c, h.x, G, 60, ECHO_COL.desert, q, !!blink || q > 0.7); break; }
        if (warnOnly) break;
        pixEllipse(c, h.x, G + 2, 70, 9, '#5a4028');
        for (let i = 0; i < 6; i++) {
          const a = t * 6 + i * 1.05, r = 20 + (i % 3) * 16;
          box(c, snap(h.x + Math.cos(a) * r) - 4, snap(G + Math.sin(a) * 4), 8, 2, '#c8a070');
        }
        break;
      }
      case 'mawmound': {    // Hügel über dem Dünenschlund: wölbt sich, bevor er hervorbricht
        const q = clamp(h.t / h.warn, 0, 1);
        outlineRing(c, h.x, G, MAW.burstR, h.bait ? '#ffd34a' : '#ffb35a', q, !!blink || q > 0.6);
        if (warnOnly) break;
        pixEllipse(c, h.x, G + 2, 50 + q * 30, 4 + q * 14, '#0a0604');
        pixEllipse(c, h.x, G + 2, 48 + q * 30, 3 + q * 13, '#8a6a40');
        pixEllipse(c, h.x - 10, G - q * 6, 30 + q * 16, 2 + q * 6, '#c8a070');
        break;
      }
      case 'boulderfall': { // Felsbrocken von der Höhlendecke: Schatten und Warnkreis, dann stürzt er herab
        if (h.t < 0) break;
        const q = clamp(h.t / RUBBLE.warn, 0, 1);
        c.save(); c.globalAlpha = 0.25 + 0.45 * q;
        pixEllipse(c, h.x, G + 2, 12 + 20 * q, 5, '#000000');
        c.restore();
        if (q > 0.1) outlineRing(c, h.x, G, IGNA.rockR + 8, '#ffb35a', q, !!blink);
        if (warnOnly) break;
        if (q > 0.55) igRock(c, h.x, mix(-60, G - IGNA.rockR, Math.pow((q - 0.55) / 0.45, 2)), q * 3, 0);
        break;
      }
      case 'rubble': {
        if (h.t < 0) break;
        const q = clamp(h.t / RUBBLE.warn, 0, 1);
        c.save(); c.globalAlpha = 0.25 + 0.45 * q;
        pixEllipse(c, h.x, G + 2, 14 + 18 * q, 5, '#000000');
        c.restore();
        if (q > 0.15) outlineRing(c, h.x, G, RUBBLE.w / 2 + 6, '#ffb35a', q, !!blink);
        if (warnOnly) break;
        if (q > 0.6) {
          const fy = mix(-40, G - 18, (q - 0.6) / 0.4);
          const col = h.snow ? ['#a8b8c8', '#f0f6ff'] : h.cave ? ['#4a4248', '#6a5e60'] : ['#4a4450', '#6a6270'];
          if (h.cave) { poly(c, col[0], [h.x - 14, fy - 30, h.x + 14, fy - 30, h.x, fy + 18]); poly(c, col[1], [h.x, fy - 30, h.x + 14, fy - 30, h.x + 2, fy + 10]); }
          else { pixEllipse(c, h.x, fy, 18, 16, col[0]); pixEllipse(c, h.x + 4, fy - 4, 9, 7, col[1]); }
        }
        break;
      }
      case 'webzone': {
        if (warnOnly) break;
        const a = h.t > h.life - 0.6 ? (h.life - h.t) / 0.6 : Math.min(1, h.t * 4);
        c.save(); c.globalAlpha *= Math.max(0, a) * 0.8;
        c.strokeStyle = '#e8e8f0'; c.lineWidth = 2;
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(snap(h.x), G - 2); c.lineTo(snap(h.x + i * 18), G - 2 - (3 - Math.abs(i)) * 4); c.stroke(); }
        box(c, h.x - 56, G - 2, 112, 2, '#c8c8d8');
        c.restore();
        break;
      }
      case 'egg': {
        const q = h.t / h.fuse;
        const wob = Math.sin(t * (10 + q * 30)) * (2 + q * 4);
        pixEllipse(c, h.x + wob, G - 14, 14, 16, '#c8c0a8');
        pixEllipse(c, h.x + wob + 3, G - 18, 6, 6, '#e8e0c8');
        if (q > 0.5) box(c, h.x + wob - 6, G - 20, 12, 2, '#7ab03a');
        break;
      }
      case 'breath': {
        if (h.t < h.warn) {
          // Warnband wie die Warnkreise: getönte Fläche, Countdown vom Hydrakopf (Arenamitte) nach außen, Kontur
          const q = clamp(h.t / h.warn, 0, 1), hot = !!blink;
          const col = '#9ae05a', w = h.r - h.l, y0 = G - 10, hh = 20;
          c.save();
          c.globalAlpha = hot ? 0.26 : 0.16;
          box(c, h.l, y0, w, hh, col);
          if (q > 0.02) {
            const fw = w * q;
            c.globalAlpha = 0.3;
            box(c, h.side < 0 ? h.r - fw : h.l, y0, fw, hh, col);
          }
          c.restore();
          // dunkle Kontur, darauf der Farbrand
          box(c, h.l - 2, y0 - 2, w + 4, 2, '#06040a'); box(c, h.l - 2, y0 + hh, w + 4, 2, '#06040a');
          box(c, h.l - 2, y0, 2, hh, '#06040a'); box(c, h.r, y0, 2, hh, '#06040a');
          box(c, h.l, y0, w, 2, col); box(c, h.l, y0 + hh - 2, w, 2, col);
          box(c, h.l, y0, 2, hh, col); box(c, h.r - 2, y0, 2, hh, col);
          if (hot) { box(c, h.l + 4, y0 + 4, w - 8, 2, '#f0ffc0'); box(c, h.l + 4, y0 + hh - 6, w - 8, 2, '#f0ffc0'); }
        } else if (!warnOnly) {
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.18;
          box(c, h.l, G - 170, h.r - h.l, 170, '#5aa03a');
          c.restore();
        }
        break;
      }
      case 'lava': {
        if (warnOnly || h.w <= 0) break;
        const x0 = h.side < 0 ? Arena.l - 40 : Arena.r - h.w, w = h.w + 40;
        glow(c, L().fireGlow, h.side < 0 ? Arena.l + h.w / 2 : Arena.r - h.w / 2, G - 10, h.w * 2 + 60, 80, 0.7 + 0.2 * Math.sin(t * 3));
        box(c, x0, G - 6, w, 20, '#a01a0a');
        box(c, x0, G - 6, w, 6, blink ? '#ff7a2a' : '#ff5a1e');
        for (let i = 0; i < w; i += 28) box(c, x0 + i + ((t * 40 + i) % 20), G - 4, 10, 2, '#ffe080');
        // gezackte Kante
        const ex = h.side < 0 ? Arena.l + h.w : Arena.r - h.w;
        for (let i = 0; i < 4; i++) box(c, ex - (h.side < 0 ? 0 : 8) + Math.sin(t * 4 + i) * 4, G - 10 - i * 4, 8, 4, '#ffb35a');
        break;
      }
    }
  }

  return {
    body(c, b, t) { const a = ART[b.id]; if (a && a.body) a.body(c, b, t); },
    back(c, b, t) { const a = ART[b.id]; if (a && a.back) a.back(c, b, t); },
    front(c, b, t) { const a = ART[b.id]; if (a && a.front) a.front(c, b, t); },
    // Sprite-Bögen vorhanden? Dann direkt gezeichnet (true), sonst backt render.js die Code-Zeichnung
    sprite(c, b, t) { const a = ART[b.id]; return !!(a && a.sprite && a.sprite(c, b, t)); },
    // Sprites unter bzw. über der gebackenen Code-Zeichnung (Hydraköpfe, Baals wahre Gestalt)
    under(c, b, t) { const a = ART[b.id]; if (a && a.under) a.under(c, b, t); },
    over(c, b, t) { const a = ART[b.id]; if (a && a.over) a.over(c, b, t); },
    // Boss hinter dem Feld (D.deep): Glühen über der Ebene, nachdem render.js den Leib in der Kulisse gebacken hat
    deepOver(c, b, t) { const a = ART[b.id]; if (a && a.deepOver) a.deepOver(c, b, t); },
    portrait(id) { const a = ART[id]; return a && a.portrait ? a.portrait() : null; },
    crest(id) { const a = ART[id]; return a && a.crest ? a.crest() : null; },      // Ausschnitt für den Lebensbalken
    shot, hazard,
    begin() { frameNo++; },
    // beim Laden stückweise backen (warmSteps, js/render.js); true = noch nicht fertig
    warm: () => { if (!queenRoof) bakeQueenRoof(); return warmRocks(); },
    look: (id) => LOOK[id] || LOOK.hell,
    core: bossCore,
    aura,
    lightK,
  };
}
