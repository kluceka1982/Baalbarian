'use strict';

/* =========================================================
   Grafik: prozedurale Kulisse, Figuren, Licht, HUD & Screens.
   Keine Bilddateien – alles wird auf das Canvas gezeichnet.
   ========================================================= */

const TORCH_X = [190, 650, 1270, 1730];

const Render = (() => {
  let scale = 1;
  let L = null;   // vorgerenderte Ebenen

  const PAR_MOUNT = 0.15, PAR_RUINS = 0.45, PAR_FRONT = 1.25;
  const MW = Math.ceil(VIEW_W + (ARENA_W - VIEW_W) * PAR_MOUNT + 4);
  const RW = Math.ceil(VIEW_W + (ARENA_W - VIEW_W) * PAR_RUINS + 4);

  const SKIN = '#b87a4c', SKIN_D = '#8e5a36', FUR = '#5a3d26', LEATHER = '#3a2618', HAIR = '#22150d';

  /* ---------------- kleine Zeichenhelfer ---------------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot = 0) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  }
  function limb(c, x1, y1, x2, y2, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function limb3(c, x1, y1, x2, y2, x3, y3, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.stroke();
  }
  function text(c, str, x, y, o = {}) {
    c.font = `${o.weight || 700} ${o.size || 16}px ${o.font || FONT_HEAD}`;
    c.textAlign = o.align || 'center';
    c.textBaseline = o.baseline || 'alphabetic';
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.blur || 16; }
    if (o.stroke !== false) {
      c.lineJoin = 'round';
      c.lineWidth = o.strokeW || 4;
      c.strokeStyle = o.stroke || 'rgba(0,0,0,0.85)';
      c.strokeText(str, x, y);
    }
    c.fillStyle = o.color || '#fff';
    c.fillText(str, x, y);
    c.shadowBlur = 0; c.shadowColor = 'transparent';
  }
  const fmt = fmtInt;
  const flick = (t, i) => 0.85 + 0.1 * Math.sin(t * 17 + i * 2.1) + 0.06 * Math.sin(t * 29 + i * 5.3);

  function makeLayer(w, h, fn) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
    const c = cv.getContext('2d');
    c.scale(scale, scale);
    fn(c, w, h);
    return { c: cv, w, h };
  }

  /* ---------------- Kulisse vorrendern ---------------- */
  function bakeSky(c, w, h) {
    const gr = c.createLinearGradient(0, 0, 0, GROUND_Y);
    gr.addColorStop(0, '#07060c');
    gr.addColorStop(0.5, '#141020');
    gr.addColorStop(0.82, '#26131f');
    gr.addColorStop(1, '#3a141a');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);

    const r = mulberry32(5);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(215,205,255,${0.15 + r() * 0.45})`;
      const s = r() < 0.9 ? 1 : 1.8;
      c.fillRect(r() * w, r() * h * 0.55, s, s);
    }

    // blutroter Mond
    const mx = 735, my = 112;
    let halo = c.createRadialGradient(mx, my, 30, mx, my, 210);
    halo.addColorStop(0, 'rgba(190,40,30,0.45)');
    halo.addColorStop(0.4, 'rgba(140,20,25,0.15)');
    halo.addColorStop(1, 'rgba(120,10,20,0)');
    c.fillStyle = halo; c.fillRect(mx - 220, my - 220, 440, 440);
    const disc = c.createRadialGradient(mx - 12, my - 14, 4, mx, my, 46);
    disc.addColorStop(0, '#f07050');
    disc.addColorStop(0.55, '#b0261c');
    disc.addColorStop(1, '#5a0c10');
    c.fillStyle = disc; ell(c, mx, my, 46, 46); c.fill();
    c.fillStyle = 'rgba(60,5,10,0.28)';
    [[-14, -8, 9], [12, 10, 7], [6, -18, 5], [-6, 16, 6]].forEach(([dx, dy, rr2]) => { ell(c, mx + dx, my + dy, rr2, rr2); c.fill(); });
    // Wolkenschleier über dem Mond
    c.fillStyle = 'rgba(9,7,13,0.75)';
    ell(c, mx - 30, my + 18, 110, 7); c.fill();
    ell(c, mx + 50, my - 6, 80, 5); c.fill();
    c.fillStyle = 'rgba(9,7,13,0.45)';
    ell(c, mx - 120, my + 40, 160, 9); c.fill();
    ell(c, 220, 150, 190, 8); c.fill();
  }

  function ridgeFn(base, a1, a2, a3, seed) {
    const r = mulberry32(seed);
    const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
    return (x) => base + Math.sin(x * 0.004 + p1) * a1 + Math.sin(x * 0.013 + p2) * a2 + Math.sin(x * 0.041 + p3) * a3;
  }
  function fillRidge(c, w, h, fn, color) {
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 16; x += 16) c.lineTo(x, fn(x));
    c.lineTo(w, h); c.closePath();
    c.fillStyle = color; c.fill();
  }

  function bakeMountains(c, w, h) {
    const far = ridgeFn(300, 48, 22, 6, 3);
    // ferne Burg auf dem Kamm
    const cx = w * 0.58, by = far(cx) + 14;
    c.fillStyle = '#150f1d';
    const towers = [[-34, 52, 12], [-16, 86, 16], [4, 64, 13], [20, 44, 10]];
    towers.forEach(([dx, th, tw]) => {
      c.fillRect(cx + dx, by - th, tw, th);
      c.beginPath(); c.moveTo(cx + dx - 3, by - th); c.lineTo(cx + dx + tw / 2, by - th - tw * 1.4); c.lineTo(cx + dx + tw + 3, by - th); c.fill();
    });
    c.fillRect(cx - 36, by - 30, 70, 30);
    c.fillStyle = 'rgba(255,120,40,0.75)';
    c.fillRect(cx - 10, by - 70, 3, 5);
    c.fillRect(cx + 9, by - 46, 2, 4);
    fillRidge(c, w, h, far, '#150f1d');
    fillRidge(c, w, h, ridgeFn(362, 28, 14, 5, 11), '#0f0b16');
    const mist = c.createLinearGradient(0, 360, 0, GROUND_Y);
    mist.addColorStop(0, 'rgba(70,35,60,0)');
    mist.addColorStop(1, 'rgba(70,35,60,0.35)');
    c.fillStyle = mist; c.fillRect(0, 360, w, GROUND_Y - 360);
  }

  function bakeRuins(c, w, h) {
    const r = mulberry32(42);
    const base = GROUND_Y - 6;
    c.fillStyle = '#120d18'; c.fillRect(0, base - 6, w, h - base + 6);

    const cols = [];
    let x = 30;
    while (x < w) {
      cols.push({ x, cw: 24 + r() * 16, ch: 110 + r() * 190, broken: r() < 0.45 });
      x += 120 + r() * 120;
    }
    const COL = '#1b1524';
    // Bögen zwischen benachbarten Säulen
    c.strokeStyle = COL; c.lineWidth = 16;
    for (let i = 0; i < cols.length - 1; i++) {
      const a = cols[i], b = cols[i + 1];
      if (a.broken || b.broken || r() < 0.4) continue;
      const top = base - Math.min(a.ch, b.ch);
      const ax = a.x + a.cw / 2, bx = b.x + b.cw / 2;
      c.beginPath(); c.arc((ax + bx) / 2, top + 8, (bx - ax) / 2, Math.PI, 0); c.stroke();
    }
    // Statue eines Kriegers
    const sx = w * 0.36;
    c.fillStyle = '#18121f';
    c.fillRect(sx - 30, base - 40, 60, 40);
    c.beginPath();
    c.moveTo(sx - 18, base - 40); c.lineTo(sx - 14, base - 150); c.quadraticCurveTo(sx, base - 175, sx + 14, base - 150);
    c.lineTo(sx + 18, base - 40); c.closePath(); c.fill();
    ell(c, sx, base - 160, 12, 14); c.fill();
    c.fillRect(sx - 2, base - 140, 4, 110);
    c.fillRect(sx - 12, base - 140, 24, 5);

    cols.forEach((col) => {
      const top = base - col.ch;
      c.fillStyle = COL;
      c.fillRect(col.x - 5, base - 14, col.cw + 10, 14);         // Sockel
      if (col.broken) {
        c.beginPath();
        c.moveTo(col.x, base); c.lineTo(col.x, top + 10);
        c.lineTo(col.x + col.cw * 0.3, top - 6); c.lineTo(col.x + col.cw * 0.5, top + 8);
        c.lineTo(col.x + col.cw * 0.75, top - 2); c.lineTo(col.x + col.cw, top + 14);
        c.lineTo(col.x + col.cw, base); c.closePath(); c.fill();
        // Trümmer daneben
        c.fillRect(col.x + col.cw + 8, base - 10, 18, 10);
      } else {
        c.fillRect(col.x, top, col.cw, col.ch);
        c.fillRect(col.x - 6, top - 10, col.cw + 12, 10);         // Kapitell
      }
      c.fillStyle = 'rgba(0,0,0,0.25)';
      for (let fx = col.x + 6; fx < col.x + col.cw - 3; fx += 7) c.fillRect(fx, top + 12, 2, col.ch - 26);
      c.fillStyle = 'rgba(190,50,45,0.13)';                          // Mondlicht-Kante
      c.fillRect(col.x + col.cw - 2, top + 6, 2, col.ch - 20);
    });

    // toter Baum
    const tx = w * 0.8;
    c.strokeStyle = '#140f1a'; c.lineCap = 'round';
    const tree = (x0, y0, ang, len, wd, d) => {
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      if (d > 0) {
        tree(x1, y1, ang - 0.35 - r() * 0.3, len * 0.72, wd * 0.65, d - 1);
        tree(x1, y1, ang + 0.3 + r() * 0.3, len * 0.68, wd * 0.6, d - 1);
      }
    };
    tree(tx, base, -Math.PI / 2 - 0.08, 70, 12, 5);
  }

  function bakeGround(c, w, h) {
    const r = mulberry32(77);
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#221b27'); gr.addColorStop(1, '#08070b');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a2e38'; c.fillRect(0, 0, w, 3);
    c.fillStyle = 'rgba(255,150,90,0.12)'; c.fillRect(0, 0, w, 1);

    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 30); c.lineTo(w, 30); c.stroke();
    for (let x = r() * 60; x < w; x += 50 + r() * 60) {
      c.beginPath(); c.moveTo(x, 3); c.lineTo(x + r() * 4 - 2, 30); c.stroke();
    }
    for (let x = r() * 80; x < w; x += 70 + r() * 70) {
      c.beginPath(); c.moveTo(x, 30); c.lineTo(x + r() * 6 - 3, h); c.stroke();
    }
    // Risse
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      let x = r() * w, y = 4 + r() * 60;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += r() * 14 - 4; y += r() * 8 - 3; c.lineTo(x, y); }
      c.stroke();
    }
    // Geröll
    for (let i = 0; i < 70; i++) {
      c.fillStyle = r() < 0.5 ? '#2a222e' : '#1c1620';
      ell(c, r() * w, 4 + r() * 10, 2 + r() * 4, 1.5 + r() * 2); c.fill();
    }
    // Knochen & Schädel
    for (let i = 0; i < 18; i++) {
      const x = r() * w, y = 8 + r() * 14, a = r() * Math.PI, l = 7 + r() * 7;
      c.strokeStyle = 'rgba(200,190,170,0.32)'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * w, y = 10 + r() * 8;
      c.fillStyle = 'rgba(190,180,160,0.4)'; ell(c, x, y, 5, 4.5); c.fill();
      c.fillStyle = 'rgba(10,8,12,0.8)'; c.fillRect(x - 3, y - 1, 2, 2); c.fillRect(x + 1, y - 1, 2, 2);
    }
    // vertrocknete Grasbüschel
    c.strokeStyle = '#2c2a22'; c.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const x = r() * w;
      for (let k = 0; k < 4; k++) {
        c.beginPath(); c.moveTo(x + k * 2, 2); c.lineTo(x + k * 2 + r() * 6 - 3, -3 - r() * 7); c.stroke();
      }
    }
  }

  function bakeVignette(c, w, h) {
    const gr = c.createRadialGradient(w / 2, h * 0.52, 200, w / 2, h * 0.52, 640);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.78)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }
  function bakeRed(c, w, h) {
    const gr = c.createRadialGradient(w / 2, h / 2, 230, w / 2, h / 2, 600);
    gr.addColorStop(0, 'rgba(170,0,0,0)');
    gr.addColorStop(1, 'rgba(190,10,10,0.95)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }
  function bakeFog(c) {
    c.save(); c.translate(128, 64); c.scale(2, 1);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(150,130,180,0.55)');
    gr.addColorStop(1, 'rgba(150,130,180,0)');
    c.fillStyle = gr; ell(c, 0, 0, 64, 64); c.fill();
    c.restore();
  }

  // Vordergrund-Äste (bleiben unterhalb der Füße, damit nichts verdeckt wird)
  const BRANCHES = (() => {
    const r = mulberry32(99);
    const out = [];
    const span = ARENA_W * PAR_FRONT + VIEW_W;
    for (let i = 0; i < 7; i++) {
      const segs = [];
      const grow = (x, y, ang, wd, d) => {
        const len = 12 + r() * 9;
        const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
        segs.push([x, y, nx, ny, wd]);
        if (d < 3) {
          grow(nx, ny, ang + (r() - 0.5) * 0.6, wd * 0.72, d + 1);
          if (r() < 0.5) grow(nx, ny, ang + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.5), wd * 0.5, d + 2);
        }
      };
      grow(0, VIEW_H + 8, -Math.PI / 2 + (r() - 0.5) * 0.9, 9, 0);
      out.push({ x: 80 + i * (span / 7) + r() * 140, segs });
    }
    return out;
  })();

  function bake() {
    L = {
      sky: makeLayer(VIEW_W, VIEW_H, bakeSky),
      mountains: makeLayer(MW, VIEW_H, bakeMountains),
      ruins: makeLayer(RW, VIEW_H, bakeRuins),
      ground: makeLayer(ARENA_W, VIEW_H - GROUND_Y, bakeGround),
      vignette: makeLayer(VIEW_W, VIEW_H, bakeVignette),
      red: makeLayer(VIEW_W, VIEW_H, bakeRed),
      fog: makeLayer(256, 128, bakeFog),
    };
  }

  function setScale(s) {
    if (L && Math.abs(s - scale) < 0.01) return;
    scale = s;
    bake();
  }

  /* ---------------- Welt-Elemente ---------------- */
  function drawFog(c, t, camX, par, y, alpha, n) {
    c.save();
    c.globalAlpha = alpha;
    const span = VIEW_W + 700;
    for (let i = 0; i < n; i++) {
      const sp = 6 + i * 2.5;
      const x = (((i * 263 + t * sp - camX * par) % span) + span) % span - 350;
      const yy = y + (i % 3) * 14 + Math.sin(t * 0.3 + i) * 6;
      c.drawImage(L.fog.c, x, yy - 45, 540, 90);
    }
    c.restore();
  }

  function flame(c, x, y, rx, h, sway, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - rx, y);
    c.bezierCurveTo(x - rx, y - h * 0.45, x - rx * 0.3 + sway, y - h * 0.7, x + sway * 1.6, y - h);
    c.bezierCurveTo(x + rx * 0.3 + sway, y - h * 0.7, x + rx, y - h * 0.45, x + rx, y);
    c.quadraticCurveTo(x, y + rx * 0.7, x - rx, y);
    c.fill();
  }

  function drawTorches(c, t, camX) {
    TORCH_X.forEach((x, i) => {
      if (x < camX - 80 || x > camX + VIEW_W + 80) return;
      const top = GROUND_Y - 118;
      c.fillStyle = '#231c24'; c.fillRect(x - 3, top, 6, 118);
      c.fillStyle = '#2e2630'; c.fillRect(x - 10, GROUND_Y - 6, 20, 6);
      c.beginPath(); c.moveTo(x - 16, top - 4); c.lineTo(x + 16, top - 4); c.lineTo(x + 9, top + 8); c.lineTo(x - 9, top + 8); c.closePath();
      c.fillStyle = '#3a3038'; c.fill();
      const f = flick(t, i), sway = Math.sin(t * 6 + i) * 2;
      c.save(); c.globalCompositeOperation = 'lighter';
      flame(c, x, top - 3, 11, 30 * f, sway, 'rgba(255,80,20,0.75)');
      flame(c, x, top - 3, 7.5, 21 * f, sway * 0.8, 'rgba(255,160,60,0.85)');
      flame(c, x, top - 3, 3.5, 11 * f, sway * 0.5, 'rgba(255,240,190,0.95)');
      c.restore();
    });
  }

  function drawLights(c, g, t) {
    const camX = g.cam.x;
    c.save(); c.globalCompositeOperation = 'lighter';
    TORCH_X.forEach((x, i) => {
      if (x < camX - 300 || x > camX + VIEW_W + 300) return;
      const y = GROUND_Y - 135, f = flick(t, i), rad = 240 * f;
      const gr = c.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,130,50,0.22)');
      gr.addColorStop(0.4, 'rgba(255,90,30,0.08)');
      gr.addColorStop(1, 'rgba(255,60,20,0)');
      c.fillStyle = gr; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    });
    const p = g.player;
    const gr = c.createRadialGradient(p.x, p.y - 50, 0, p.x, p.y - 50, 170);
    gr.addColorStop(0, 'rgba(255,150,80,0.08)');
    gr.addColorStop(1, 'rgba(255,150,80,0)');
    c.fillStyle = gr; c.fillRect(p.x - 170, p.y - 220, 340, 340);
    c.restore();
  }

  function drawPortals(c, g) {
    for (const po of g.portals) {
      const k = po.t / po.dur;
      const a = Math.sin(Math.min(1, k) * Math.PI);
      const hh = po.h * 0.75 + 24, cy = GROUND_Y - hh / 2 - 2;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.translate(po.x, cy); c.scale(1, hh / 60);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 44);
      gr.addColorStop(0, `rgba(170,80,230,${0.6 * a})`);
      gr.addColorStop(0.5, `rgba(100,40,160,${0.25 * a})`);
      gr.addColorStop(1, 'rgba(60,20,100,0)');
      c.fillStyle = gr; ell(c, 0, 0, 44, 44); c.fill();
      c.restore();
      c.fillStyle = `rgba(8,4,14,${0.75 * a})`;
      ell(c, po.x, cy, 11 * a, hh * 0.42); c.fill();
    }
  }

  function shadow(c, x, w, above) {
    const k = clamp(1 - above / 220, 0.35, 1);
    c.fillStyle = `rgba(0,0,0,${0.5 * k})`;
    ell(c, x, GROUND_Y + 2, w * k, 5 * k); c.fill();
  }

  function glowEye(c, x, y, col, alert, r = 1.8) {
    if (alert) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const gr = c.createRadialGradient(x, y, 0, x, y, 9);
      gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(x - 9, y - 9, 18, 18);
      c.restore();
    }
    c.fillStyle = alert ? '#ffffff' : col;
    ell(c, x, y, r, r); c.fill();
  }

  function drawTrail(c, cx, cy, a0, a1, alpha, rgb = '255,200,140', rad = 52) {
    if (a1 <= a0 || alpha <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    c.strokeStyle = `rgba(${rgb},${0.3 * alpha})`; c.lineWidth = 26;
    c.beginPath(); c.arc(cx, cy, rad, a0, a1); c.stroke();
    c.strokeStyle = `rgba(255,245,225,${0.85 * alpha})`; c.lineWidth = 3;
    c.beginPath(); c.arc(cx, cy, rad + 18, a0 + (a1 - a0) * 0.15, a1); c.stroke();
    c.restore();
  }

  /* ---------------- der Barbar ---------------- */
  function playerPose(p, t) {
    const P = {
      arm: 1.0, sword: -0.55, back: [-9, -42],
      legA: 0.05, legB: -0.05, bendA: 0.12, bendB: 0.12,
      lean: 0, kick: 0, trail: null, trailA: 0, block: false, whirl: false,
      bob: Math.sin(t * 3) * 1.2,
    };
    if (p.dead) { P.arm = 1.4; P.sword = 1.2; P.bob = 0; return P; }

    if (p.onGround && Math.abs(p.vx) > 1 && !p.attack) {
      const s = Math.sin(p.runPhase);
      P.legA = s * 0.65; P.legB = -s * 0.65;
      P.bendA = 0.15 + Math.max(0, -P.legA) * 1.1;
      P.bendB = 0.15 + Math.max(0, -P.legB) * 1.1;
      P.bob = -Math.abs(Math.cos(p.runPhase)) * 2.5;
      P.lean = 0.07;
      P.back = [-9 - s * 8, -42];
    }
    if (!p.onGround) {
      P.legA = 0.7; P.bendA = 1.2; P.legB = -0.2; P.bendB = 0.6;
      P.arm = 0.2; P.sword = -0.9; P.back = [-16, -56];
    }

    if (p.whirl) {
      const a = p.whirl.t * 26;
      P.arm = a; P.sword = a; P.whirl = true; P.back = [-24, -58]; P.lean = 0;
    } else if (p.attack) {
      const a = p.attack, c = a.cfg, tt = a.t;
      if (a.type === 'slash') {
        if (tt < c.windup) {
          const k = easeOut(tt / c.windup);
          P.arm = lerp(1.0, -2.3, k); P.sword = lerp(-0.55, -2.1, k); P.lean = -0.08 * k;
        } else if (tt < c.windup + c.active) {
          const k = (tt - c.windup) / c.active;
          P.arm = lerp(-2.3, 1.25, k); P.sword = lerp(-2.1, 1.15, k); P.lean = 0.14;
          P.trail = [-2.2, (P.arm + P.sword) / 2]; P.trailA = 1;
        } else {
          const k = Math.min(1, (tt - c.windup - c.active) / c.recovery);
          P.arm = lerp(1.25, 1.0, k); P.sword = lerp(1.15, -0.55, easeOut(k)); P.lean = 0.14 * (1 - k);
          if (k < 0.4) { P.trail = [lerp(-2.2, 1.2, k / 0.4), 1.2]; P.trailA = 1 - k / 0.4; }
        }
        P.back = [-14, -50];
      } else {
        let k;
        if (tt < c.windup) k = (tt / c.windup) * 0.6;
        else if (tt < c.windup + c.active) k = 1;
        else k = Math.max(0, 1 - (tt - c.windup - c.active) / c.recovery);
        P.kick = k; P.arm = 0.5; P.sword = -1.1; P.lean = -0.18 * k; P.back = [-18, -54];
        P.legB = -0.12; P.bendB = 0.1;
      }
    } else if (p.blocking) {
      P.arm = 0.15; P.sword = -1.45; P.block = true; P.lean = -0.04;
    } else if (p.hurtT > 0) {
      P.arm = -0.6; P.sword = -1.7; P.lean = -0.22; P.back = [-18, -60];
    }
    return P;
  }

  function drawLeg(c, hx, hy, a, bend, skin) {
    const kx = hx + Math.sin(a) * 17, ky = hy + Math.cos(a) * 17;
    const sa = a - bend;
    const fx = kx + Math.sin(sa) * 18, fy = ky + Math.cos(sa) * 18;
    limb3(c, hx, hy, kx, ky, fx, fy, 9, skin);
    // Fellstiefel
    const mx = kx + Math.sin(sa) * 9, my = ky + Math.cos(sa) * 9;
    limb(c, mx, my, fx, fy, 10.5, FUR);
    c.fillStyle = LEATHER; ell(c, fx + 3, fy - 1, 7, 4.5, -sa + Math.PI / 2 - Math.PI / 2); c.fill();
  }

  function drawSword(c, x, y, ang, glow) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const len = 58;
    c.fillStyle = '#8a6a3a'; ell(c, -12, 0, 3.2, 3.2); c.fill();
    c.fillStyle = LEATHER; c.fillRect(-11, -2.2, 11, 4.4);
    c.fillStyle = '#a07a40'; c.fillRect(0, -8, 4, 16);
    const gr = c.createLinearGradient(0, -4, 0, 4);
    gr.addColorStop(0, '#eef2f7'); gr.addColorStop(0.5, '#aab3c0'); gr.addColorStop(1, '#6c7480');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(4, -4); c.lineTo(len - 9, -3.2); c.lineTo(len, 0); c.lineTo(len - 9, 3.2); c.lineTo(4, 4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,66,76,0.7)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(7, 0); c.lineTo(len - 13, 0); c.stroke();
    if (glow) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(255,140,40,0.65)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(4, -4); c.lineTo(len - 9, -3.2); c.lineTo(len, 0); c.lineTo(len - 9, 3.2); c.lineTo(4, 4); c.stroke();
    }
    c.restore();
  }

  function drawPlayer(c, p, t) {
    const P = playerPose(p, t);
    shadow(c, p.x, 22, GROUND_Y - p.y);
    c.save();
    c.translate(p.x, p.y);
    if (p.invuln > 0 && !p.dead && Math.floor(t * 18) % 2 === 0) c.globalAlpha = 0.4;

    const full = p.energy >= ENERGY.max && !p.dead;
    if (full) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 8);
      c.save(); c.globalCompositeOperation = 'lighter';
      const gr = c.createRadialGradient(0, -42, 0, 0, -42, 75);
      gr.addColorStop(0, `rgba(255,150,40,${0.3 * pulse})`);
      gr.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = gr; c.fillRect(-75, -117, 150, 150);
      c.restore();
    }

    c.scale(p.facing, p.crouching ? 0.68 : 1);
    if (p.dead) c.rotate(-Math.min(1, p.deadT * 2.4) * 1.5);
    else c.rotate(P.lean);

    const by = P.bob, hipY = -36 + by;

    // Whirl-Ring hinter der Figur
    if (P.whirl) {
      const a = p.whirl.t * 26;
      drawTrail(c, 0, -42, a - 2.4, a, 1, '255,190,110', 62);
      drawTrail(c, 0, -42, a + Math.PI - 2.4, a + Math.PI, 0.8, '255,190,110', 62);
    }

    drawLeg(c, -3, hipY, P.legB, P.bendB, SKIN_D);

    const shX = 6, shY = -62 + by;
    const handX = shX + Math.cos(P.arm) * 22, handY = shY + Math.sin(P.arm) * 22;
    const bsx = -7, bsy = -62 + by;

    if (!P.block) {
      const bx = P.back[0], byy = P.back[1] + by;
      limb3(c, bsx, bsy, (bsx + bx) / 2 - 2, (bsy + byy) / 2 + 2, bx, byy, 8, SKIN_D);
      c.fillStyle = SKIN_D; ell(c, bx, byy, 4.5, 4.5); c.fill();
    }

    // Rumpf
    c.fillStyle = SKIN;
    c.beginPath();
    c.moveTo(-9, hipY); c.lineTo(9, hipY); c.lineTo(14, -63 + by);
    c.quadraticCurveTo(0, -70 + by, -13, -63 + by); c.closePath(); c.fill();
    c.fillStyle = 'rgba(40,15,5,0.28)';
    c.beginPath(); c.moveTo(-9, hipY); c.lineTo(-2, hipY); c.lineTo(-4, -64 + by); c.lineTo(-13, -63 + by); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(70,35,20,0.5)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(2, -58 + by); c.quadraticCurveTo(7, -55 + by, 12, -58 + by); c.stroke();
    c.beginPath(); c.moveTo(3, -50 + by); c.lineTo(9, -50 + by); c.moveTo(3, -45 + by); c.lineTo(9, -45 + by); c.stroke();
    limb(c, -11, -63 + by, 9, -40 + by, 4, LEATHER);
    // Gürtel & Lendenschurz
    c.fillStyle = FUR;
    c.beginPath();
    c.moveTo(-11, hipY - 2); c.lineTo(11, hipY - 2); c.lineTo(10, hipY + 14);
    c.lineTo(5, hipY + 10); c.lineTo(1, hipY + 16); c.lineTo(-4, hipY + 10); c.lineTo(-10, hipY + 15);
    c.closePath(); c.fill();
    c.fillStyle = '#2e1f14'; c.fillRect(-11, hipY - 5, 22, 5);
    c.fillStyle = '#c9a24a'; c.fillRect(1, hipY - 5, 5, 5);
    // Fell-Schulter
    c.fillStyle = FUR; ell(c, -6, -63 + by, 10, 6, -0.2); c.fill();
    c.strokeStyle = '#3e2a1a'; c.lineWidth = 1.5;
    for (let i = -14; i <= 2; i += 4) { c.beginPath(); c.moveTo(i, -60 + by); c.lineTo(i - 1, -56 + by); c.stroke(); }

    // vorderes Bein / Tritt
    if (P.kick > 0) drawLeg(c, 3, hipY, P.kick * 1.55, (1 - P.kick) * 1.3, SKIN);
    else drawLeg(c, 3, hipY, P.legA, P.bendA, SKIN);

    // Kopf
    const hx = 3, hy = -76 + by;
    c.fillStyle = SKIN_D; c.fillRect(-1, hy + 4, 7, 7);
    c.fillStyle = HAIR;
    c.beginPath(); c.moveTo(hx - 2, hy - 8); c.quadraticCurveTo(hx - 19, hy - 4, hx - 15, hy + 17);
    c.lineTo(hx - 9, hy + 10); c.lineTo(hx - 6, hy + 18); c.lineTo(hx - 2, hy + 6); c.closePath(); c.fill();
    c.fillStyle = SKIN; ell(c, hx, hy, 8, 9); c.fill();
    c.fillStyle = HAIR;
    c.beginPath(); c.moveTo(hx - 2, hy + 3); c.lineTo(hx + 8, hy + 2); c.lineTo(hx + 6, hy + 11); c.lineTo(hx, hy + 13); c.lineTo(hx - 4, hy + 7); c.closePath(); c.fill();
    c.fillStyle = '#4a4f58'; c.beginPath(); c.arc(hx, hy - 2, 9.5, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = '#6c727c'; c.fillRect(hx - 10, hy - 3, 20, 3); c.fillRect(hx + 5, hy - 3, 2.5, 7);
    c.fillStyle = '#d2c3a0';
    c.beginPath(); c.moveTo(hx - 6, hy - 7); c.quadraticCurveTo(hx - 19, hy - 9, hx - 16, hy - 25); c.quadraticCurveTo(hx - 12, hy - 13, hx - 2, hy - 10); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(hx + 5, hy - 8); c.quadraticCurveTo(hx + 18, hy - 11, hx + 15, hy - 26); c.quadraticCurveTo(hx + 11, hy - 14, hx + 1, hy - 10); c.closePath(); c.fill();
    c.fillStyle = p.dead ? '#3a2a20' : '#ffcf7a'; c.fillRect(hx + 3.5, hy - 1, 3, 2);

    if (P.block) {
      const bx = handX - 3, byy = handY + 4;
      limb3(c, bsx, bsy, (bsx + bx) / 2, (bsy + byy) / 2 + 6, bx, byy, 8, SKIN_D);
    }

    // Schwertarm + Schwert
    if (P.trail) drawTrail(c, shX, shY, P.trail[0], P.trail[1], P.trailA);
    limb(c, shX, shY, handX, handY, 8.5, SKIN);
    limb(c, shX + Math.cos(P.arm) * 13, shY + Math.sin(P.arm) * 13, shX + Math.cos(P.arm) * 20, shY + Math.sin(P.arm) * 20, 9.5, LEATHER);
    drawSword(c, handX, handY, P.sword, full);
    c.fillStyle = SKIN_D; ell(c, handX, handY, 4.6, 4.6); c.fill();

    // Blockschild aus Licht
    if (P.block) {
      const pf = p.perfectFlash > 0, bf = p.blockFlash > 0;
      const rgb = pf ? '255,255,255' : '130,175,255';
      const a = pf ? 0.95 : bf ? 0.75 : 0.32 + 0.08 * Math.sin(t * 10);
      c.save(); c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(${rgb},${a * 0.18})`;
      c.beginPath(); c.moveTo(4, -46); c.arc(4, -46, 40, -1.2, 1.2); c.closePath(); c.fill();
      c.strokeStyle = `rgba(${rgb},${a})`; c.lineWidth = pf ? 5 : 3;
      c.beginPath(); c.arc(4, -46, 40, -1.2, 1.2); c.stroke();
      c.restore();
    }
    c.restore();
  }

  /* ---------------- Gegner ---------------- */
  function windupK(e) { return e.state === 'windup' ? clamp(1 - e.t / e.T.windup, 0, 1) : 0; }

  function drawGhoul(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 12) * (moving ? 1 : 0.12);
    const wk = windupK(e), atk = e.state === 'attack', stag = e.state === 'stagger';
    const by = wk * 6 + Math.sin(e.animT * 4);
    const SK = col('#76866f'), SKD = col('#4b5848');

    limb3(c, -4, -26 + by, -10 - run * 6, -13 + by * 0.5, -6 - run * 9, 0, 6, SKD);
    const bh = atk ? [38, -40] : wk ? [-2, -58] : [18 - run * 5, -10];
    limb3(c, 8, -42 + by, 12, -28 + by, bh[0] - 4, bh[1], 5, SKD);

    c.fillStyle = SK;
    ell(c, 6, -36 + by, 17, 11, atk ? 0.2 : 0.55 - wk * 0.3 + (stag ? -0.4 : 0)); c.fill();
    c.fillStyle = SKD;
    for (let i = 0; i < 4; i++) { ell(c, -6 + i * 5, -44 + by - i * 1.5, 2, 2); c.fill(); }
    c.strokeStyle = 'rgba(30,40,30,0.5)'; c.lineWidth = 1;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(2 + i * 5, -40 + by); c.lineTo(5 + i * 5, -30 + by); c.stroke(); }

    limb3(c, 2, -26 + by, 8 + run * 6, -13 + by * 0.5, 4 + run * 9, 0, 6.5, SK);

    const hx = atk ? 28 : 22, hy = -44 + by - (atk ? 2 : 0);
    c.fillStyle = SK; ell(c, hx, hy, 9, 8); c.fill();
    c.fillStyle = col('#1a1012');
    const open = atk || wk > 0.5 ? 5 : 1;
    c.beginPath(); c.moveTo(hx + 2, hy + 3); c.lineTo(hx + 10, hy + 2 + open); c.lineTo(hx + 3, hy + 7); c.closePath(); c.fill();
    glowEye(c, hx + 4, hy - 2, col('#c8ff7a'), wk > 0 || atk, 2);

    const fh = atk ? [46, -38] : wk ? [4, -64] : [26 + run * 5, -12];
    limb3(c, 12, -42 + by, 18, -30 + by, fh[0], fh[1], 5.5, SK);
    c.strokeStyle = col('#d8d0b8'); c.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(fh[0], fh[1]); c.lineTo(fh[0] + 6, fh[1] + i * 3 + 2); c.stroke(); }
  }

  function drawCultist(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 9) * (moving ? 1 : 0);
    const wk = windupK(e), atk = e.state === 'attack', rec = e.state === 'recover';

    c.fillStyle = col('#141018');
    ell(c, -6 + run * 5, -2, 6, 3); c.fill();
    ell(c, 6 - run * 5, -2, 6, 3); c.fill();

    // Sichelarm (hinten)
    let wa = 1.3;
    if (wk > 0) wa = lerp(1.2, -2.4, easeOut(wk));
    else if (atk) wa = 0.6;
    else if (rec) wa = 0.9;
    const sx = -4, sy = -58;
    const hx = sx + Math.cos(wa) * 20, hy = sy + Math.sin(wa) * 20;
    if (atk) drawTrail(c, sx, sy, -2.4, 0.6, 0.7, '220,120,120', 34);
    limb(c, sx, sy, hx, hy, 6, col('#231c2b'));
    c.save(); c.translate(hx, hy); c.rotate(wa - 0.2);
    c.strokeStyle = col('#4a3a2a'); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-4, 0); c.lineTo(16, 0); c.stroke();
    c.strokeStyle = col('#b4bac2'); c.lineWidth = 3; c.beginPath(); c.arc(16, -9, 10, Math.PI * 0.5, Math.PI * 1.6, true); c.stroke();
    c.restore();

    // Robe
    c.fillStyle = col('#2a2233');
    c.beginPath(); c.moveTo(-17, 0); c.lineTo(17, 0); c.lineTo(11, -62); c.lineTo(-11, -62); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-4, -30); c.lineTo(-8, -2); c.moveTo(5, -30); c.lineTo(8, -2); c.stroke();
    c.fillStyle = col('#6a1f2a'); c.fillRect(-17, -5, 34, 4); c.fillRect(-11, -36, 22, 4);

    // Kapuze
    c.fillStyle = col('#1f1828');
    c.beginPath(); c.moveTo(-12, -58); c.quadraticCurveTo(-13, -86, 3, -88); c.quadraticCurveTo(16, -82, 13, -58); c.closePath(); c.fill();
    c.fillStyle = '#050308'; ell(c, 7, -70, 5.5, 7); c.fill();
    glowEye(c, 5.5, -71, col('#ff6a3a'), wk > 0 || atk, 1.4);
    glowEye(c, 9.5, -71, col('#ff6a3a'), wk > 0 || atk, 1.4);

    // Schild
    const broken = e.shieldBroken > 0;
    const aside = wk > 0 || atk || rec;
    c.save();
    if (broken) { c.translate(12, -14); c.rotate(1.15); }
    else if (aside) { c.translate(4, -38); c.rotate(-0.4); }
    else c.translate(17, -40);
    limb(c, -10, -16, -2, 0, 5, col('#231c2b'));
    rr(c, -7, -26, 14, 52, 5);
    c.fillStyle = col('#454a56'); c.fill();
    c.strokeStyle = broken ? `rgba(255,170,80,${0.6 + 0.4 * Math.sin(t * 14)})` : col('#8b909c');
    c.lineWidth = 2; c.stroke();
    c.fillStyle = col('#7a1a1a'); ell(c, 0, 0, 4, 4); c.fill();
    c.strokeStyle = col('#7a1a1a'); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, -18); c.lineTo(0, -7); c.moveTo(0, 7); c.lineTo(0, 18); c.stroke();
    if (broken) {
      c.strokeStyle = '#120c10'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-6, -14); c.lineTo(1, -4); c.lineTo(-3, 6); c.lineTo(5, 16); c.stroke();
    }
    c.restore();
  }

  function drawArcher(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 10) * (moving ? 1 : 0);
    const wk = windupK(e);
    const BONE = col('#cfc8b6'), BD = col('#8f8878');

    // zerrissener Umhang
    c.fillStyle = col('#1d1a24');
    c.beginPath(); c.moveTo(-2, -66); c.lineTo(-17, -30); c.lineTo(-11, -34); c.lineTo(-15, -20); c.lineTo(-6, -32); c.lineTo(-3, -40); c.closePath(); c.fill();

    limb3(c, -2, -34, -4 - run * 6, -17, -3 - run * 9, 0, 3.5, BD);
    limb3(c, 2, -34, 4 + run * 6, -17, 3 + run * 9, 0, 3.5, BONE);
    c.fillStyle = BONE; ell(c, 0, -35, 7, 3.5); c.fill();
    limb(c, 0, -35, 2, -60, 3, BONE);
    c.strokeStyle = BONE; c.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(3, -57 + i * 5, 7 - i, 2.2, 0, 0, Math.PI); c.stroke(); }

    c.fillStyle = BONE; ell(c, 4, -68, 7, 7.5); c.fill();
    c.fillStyle = BD; c.fillRect(2, -63, 8, 4);
    c.fillStyle = '#120e14'; ell(c, 6.5, -69, 2.4, 2.4); c.fill();
    glowEye(c, 6.5, -69, col('#7ad0ff'), wk > 0, 1.3);

    const bowX = 20, bowY = -ARROW.height;
    const pull = wk > 0 ? easeOut(wk) : 0;
    const tipX = bowX - 10 + 24 * Math.cos(1.15), tipDy = 24 * Math.sin(1.15);
    const sx = tipX - pull * 16;
    limb(c, 0, -58, sx, bowY, 2.8, BD);
    c.strokeStyle = col('#5a3d26'); c.lineWidth = 3;
    c.beginPath(); c.arc(bowX - 10, bowY, 24, -1.15, 1.15); c.stroke();
    c.strokeStyle = col('#d8d0c0'); c.lineWidth = 1;
    c.beginPath(); c.moveTo(tipX, bowY - tipDy); c.lineTo(sx, bowY); c.lineTo(tipX, bowY + tipDy); c.stroke();
    if (pull > 0) {
      limb(c, sx, bowY, sx + 34, bowY, 2, col('#8a6a4a'));
      c.fillStyle = col('#c8ccd2');
      c.beginPath(); c.moveTo(sx + 34, bowY - 3.5); c.lineTo(sx + 41, bowY); c.lineTo(sx + 34, bowY + 3.5); c.fill();
    }
    limb(c, 3, -58, bowX + 12, bowY, 2.8, BONE);
  }

  function drawBrute(c, e, t, col) {
    const moving = Math.abs(e.vx) > 5;
    const run = Math.sin(e.animT * 6) * (moving ? 1 : 0);
    const wk = windupK(e), atk = e.state === 'attack', rec = e.state === 'recover';
    const SK = col('#5f6a75'), SKD = col('#434b54'), IRON = col('#33363d');
    const by = wk * 4 + Math.sin(e.animT * 2.5) * 1.5;

    limb3(c, -10, -48, -12 - run * 6, -24, -12 - run * 10, -2, 14, SKD);
    limb3(c, 10, -48, 12 + run * 6, -24, 12 + run * 10, -2, 14, SK);
    c.fillStyle = col('#1e1a1e'); ell(c, -10 - run * 10, -3, 10, 5); c.fill(); ell(c, 14 + run * 10, -3, 10, 5); c.fill();

    limb3(c, -20, -86 + by, -28, -66 + by, -24, -48 + by, 12, SKD);

    c.fillStyle = col('#3a2a22');
    c.beginPath(); c.moveTo(-18, -52); c.lineTo(20, -52); c.lineTo(16, -28); c.lineTo(2, -34); c.lineTo(-14, -30); c.closePath(); c.fill();

    c.fillStyle = SK;
    c.beginPath(); c.moveTo(-20, -48 + by); c.lineTo(22, -48 + by); c.lineTo(30, -92 + by);
    c.quadraticCurveTo(4, -104 + by, -26, -92 + by); c.closePath(); c.fill();
    c.fillStyle = col('#6d7884'); ell(c, 6, -64 + by, 16, 13); c.fill();
    limb(c, -22, -90 + by, 22, -52 + by, 5, IRON);
    c.strokeStyle = 'rgba(30,20,25,0.7)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-10, -78 + by); c.lineTo(-2, -70 + by); c.moveTo(-8, -72 + by); c.lineTo(-4, -76 + by); c.stroke();

    c.fillStyle = SK; ell(c, 10, -102 + by, 10, 10); c.fill();
    c.fillStyle = IRON; rr(c, 6, -111 + by, 15, 17, 3); c.fill();
    const eyeCol = e.unblockable && (wk > 0 || atk) ? '#ff3030' : '#ffcc33';
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = eyeCol; c.fillRect(9, -105 + by, 11, 2.4);
    if (wk > 0 || atk) { c.fillStyle = 'rgba(255,220,120,0.4)'; c.fillRect(6, -108 + by, 17, 8); }
    c.restore();

    c.fillStyle = IRON; ell(c, 22, -90 + by, 13, 8); c.fill();
    c.fillStyle = col('#8b909c');
    for (let i = 0; i < 3; i++) {
      const px = 12 + i * 8;
      c.beginPath(); c.moveTo(px, -95 + by); c.lineTo(px + 3, -106 + by); c.lineTo(px + 6, -95 + by); c.fill();
    }

    let aa = 0.9;
    if (wk > 0) aa = lerp(0.9, -2.2, easeOut(wk));
    else if (atk) aa = lerp(-2.2, 1.0, clamp(1 - e.t / e.T.active, 0, 1));
    else if (rec) aa = 1.1;
    const shx = 20, shy = -86 + by;
    const hx = shx + Math.cos(aa) * 30, hy = shy + Math.sin(aa) * 30;
    if (atk) drawTrail(c, shx, shy, -2.2, aa, 0.9, e.unblockable ? '255,60,40' : '220,220,230', 60);
    limb(c, shx, shy, hx, hy, 12, SK);
    c.save(); c.translate(hx, hy); c.rotate(aa - 0.4);
    c.fillStyle = col('#3a2618'); c.fillRect(-6, -2.5, 22, 5);
    c.beginPath(); c.moveTo(14, -10); c.lineTo(60, -14); c.lineTo(64, 6); c.lineTo(14, 6); c.closePath();
    c.fillStyle = col('#7c828c'); c.fill();
    c.strokeStyle = col('#c8ccd2'); c.lineWidth = 2;
    c.beginPath(); c.moveTo(14, 6); c.lineTo(64, 6); c.stroke();
    if (e.unblockable && (wk > 0 || atk)) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = `rgba(255,40,30,${0.6 + 0.4 * Math.sin(t * 30)})`; c.lineWidth = 4;
      c.beginPath(); c.moveTo(14, -10); c.lineTo(60, -14); c.lineTo(64, 6); c.lineTo(14, 6); c.closePath(); c.stroke();
    }
    c.restore();
    c.fillStyle = SK; ell(c, hx, hy, 7, 7); c.fill();
  }

  const DRAWERS = { ghoul: drawGhoul, cultist: drawCultist, archer: drawArcher, brute: drawBrute };

  function drawEnemy(c, e, t) {
    shadow(c, e.x, e.w * 0.6, GROUND_Y - e.y);
    c.save();
    c.translate(e.x, e.y);
    c.globalAlpha = e.spawnAlpha;

    if (e.elite || (e.unblockable && (e.state === 'windup' || e.state === 'attack'))) {
      const red = e.unblockable && (e.state === 'windup' || e.state === 'attack');
      const pulse = 0.7 + 0.3 * Math.sin(t * (red ? 20 : 5));
      c.save(); c.globalCompositeOperation = 'lighter';
      const rad = e.h * 0.85;
      const gr = c.createRadialGradient(0, -e.h / 2, 0, 0, -e.h / 2, rad);
      gr.addColorStop(0, red ? `rgba(255,30,20,${0.8 * pulse})` : `rgba(255,120,30,${0.28 * pulse})`);
      gr.addColorStop(1, 'rgba(255,60,20,0)');
      c.fillStyle = gr; c.fillRect(-rad, -e.h / 2 - rad, rad * 2, rad * 2);
      c.restore();
    }

    c.scale(e.facing * e.scale, e.scale);
    const flash = e.flash > 0;
    const col = flash ? () => '#ffffff' : (x) => x;
    DRAWERS[e.type](c, e, t, col);
    c.restore();
  }

  function drawEnemyOverlay(c, e, t) {
    // Angriffs-Ankündigung
    if (e.state === 'windup') {
      const k = windupK(e);
      const y = e.y - e.h - (e.type === 'brute' ? 72 : 20);   // über der erhobenen Waffe
      c.save();
      c.globalAlpha = 0.65 + 0.35 * Math.sin(t * 30);
      text(c, e.unblockable ? '!!' : '!', e.x, y, { size: 20 + k * 10, weight: 900, color: e.unblockable ? '#ff3a2a' : '#ffffff', strokeW: 5 });
      c.restore();
      if (e.type === 'archer') {
        c.save();
        c.strokeStyle = `rgba(255,70,50,${0.15 + 0.45 * k})`;
        c.setLineDash([6, 6]); c.lineWidth = 1.5;
        const ay = GROUND_Y - ARROW.height;
        c.beginPath(); c.moveTo(e.x + e.facing * 30, ay); c.lineTo(e.x + e.facing * (30 + 220 * k), ay); c.stroke();
        c.restore();
      }
    }
    // Lebensleiste
    if ((e.hpShowT > 0 || e.elite) && e.state !== 'spawn') {
      const w = e.elite ? 64 : 36, x = e.x - w / 2, y = e.y - e.h - 12;
      c.save();
      c.globalAlpha = e.elite ? 1 : Math.min(1, e.hpShowT * 2);
      c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(x - 1, y - 1, w + 2, 6);
      c.fillStyle = e.elite ? '#ff7a2a' : '#c0302a';
      c.fillRect(x, y, w * clamp(e.hp / e.maxHp, 0, 1), 4);
      if (e.elite) text(c, tr('hud.champion'), e.x, y - 5, { size: 11, color: '#ffb35a', strokeW: 3 });
      c.restore();
    }
  }

  function drawArrows(c, g) {
    for (const a of g.arrows) {
      c.save(); c.translate(a.x, a.y); c.scale(Math.sign(a.vx) || 1, 1);
      c.save(); c.globalCompositeOperation = 'lighter';
      limb(c, -44, 0, -14, 0, 2, 'rgba(255,200,150,0.25)');
      c.restore();
      limb(c, -14, 0, 12, 0, 2, '#8a6a4a');
      c.fillStyle = '#c8ccd2';
      c.beginPath(); c.moveTo(12, -3.5); c.lineTo(20, 0); c.lineTo(12, 3.5); c.fill();
      c.fillStyle = '#8a1a1a';
      c.beginPath(); c.moveTo(-14, 0); c.lineTo(-19, -4); c.lineTo(-10, 0); c.lineTo(-19, 4); c.fill();
      c.restore();
    }
  }

  function drawParticles(c, g) {
    for (const add of [false, true]) {
      c.save();
      if (add) c.globalCompositeOperation = 'lighter';
      for (const pt of g.particles) {
        if (pt.add !== add) continue;
        c.globalAlpha = clamp(pt.life / pt.max, 0, 1);
        c.fillStyle = pt.color;
        const s = pt.size;
        c.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
      }
      c.restore();
    }
  }

  function drawTexts(c, g) {
    for (const tx of g.texts) {
      c.save();
      c.globalAlpha = clamp((tx.life / tx.max) * 2, 0, 1);
      text(c, tx.text, tx.x, tx.y, { size: tx.size, color: tx.color, strokeW: 4 });
      c.restore();
    }
  }

  function drawBranches(c, camX) {
    c.save();
    c.strokeStyle = '#040306'; c.lineCap = 'round';
    for (const b of BRANCHES) {
      const ox = b.x - camX * PAR_FRONT;
      if (ox < -120 || ox > VIEW_W + 120) continue;
      for (const s of b.segs) {
        c.lineWidth = s[4];
        c.beginPath(); c.moveTo(ox + s[0], s[1]); c.lineTo(ox + s[2], s[3]); c.stroke();
      }
    }
    c.restore();
    const gr = c.createLinearGradient(0, VIEW_H - 60, 0, VIEW_H);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = gr; c.fillRect(0, VIEW_H - 60, VIEW_W, 60);
  }

  /* ---------------- HUD ---------------- */
  function drawKey(c, label, x, y) {
    c.font = `700 12px ${FONT_UI}`;
    const w = Math.max(24, c.measureText(label).width + 14), h = 24;
    rr(c, x, y - h / 2, w, h, 5);
    c.fillStyle = 'rgba(34,27,38,0.95)'; c.fill();
    c.strokeStyle = '#8a7a6a'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 3, y + h / 2 - 4, w - 6, 2);
    c.fillStyle = '#f2e4c8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, x + w / 2, y);
    c.textBaseline = 'alphabetic';
    return w;
  }

  // Tastenbeschriftung; '{space}' wird je nach Sprache ersetzt
  const keyLabel = (k) => (k === '{space}' ? tr('key.space') : k);

  function drawStrip(c, y, alpha) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    c.font = `600 12px ${FONT_UI}`;
    // Breite vorab messen
    let total = 0;
    const parts = tr('strip').map(([rawKeys, label]) => {
      const keys = rawKeys.map(keyLabel);
      let w = 0;
      keys.forEach((k) => { w += Math.max(24, c.measureText(k).width + 14) + 3; });
      const lw = c.measureText(label).width;
      w += lw + 6;
      total += w + 14;
      return { keys, label, w };
    });
    total -= 14;
    const bandH = 36;
    const gr = c.createLinearGradient(0, 0, VIEW_W, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.15, 'rgba(0,0,0,0.6)');
    gr.addColorStop(0.85, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, y - bandH / 2, VIEW_W, bandH);
    let x = (VIEW_W - total) / 2;
    for (const p of parts) {
      for (const k of p.keys) x += drawKey(c, k, x, y) + 3;
      c.font = `600 12px ${FONT_UI}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillStyle = '#c8b8a0'; c.fillText(p.label, x + 3, y);
      c.textBaseline = 'alphabetic';
      x += c.measureText(p.label).width + 6 + 14;
    }
    c.restore();
  }

  function drawHUD(c, g, t) {
    const p = g.player;
    const x = 22, y = 20, w = 260, h = 18;

    // Lebensleiste
    rr(c, x - 4, y - 4, w + 8, h + 8, 5); c.fillStyle = 'rgba(0,0,0,0.6)'; c.fill();
    c.fillStyle = '#2a0c10'; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(240,210,170,0.85)'; c.fillRect(x, y, w * clamp(p.hpLag / p.maxHp, 0, 1), h);
    const hg = c.createLinearGradient(0, y, 0, y + h);
    hg.addColorStop(0, '#e2483a'); hg.addColorStop(1, '#801418');
    c.fillStyle = hg; c.fillRect(x, y, w * clamp(p.hp / p.maxHp, 0, 1), h);
    if (p.hp / p.maxHp < 0.3 && !p.dead) {
      c.fillStyle = `rgba(255,255,255,${0.15 + 0.15 * Math.sin(t * 8)})`;
      c.fillRect(x, y, w * clamp(p.hp / p.maxHp, 0, 1), h);
    }
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(x, y, w, 2);
    c.strokeStyle = '#6a3a30'; c.lineWidth = 1.5; c.strokeRect(x, y, w, h);
    text(c, tr('hud.health'), x + 6, y + 13.5, { size: 11, align: 'left', color: '#f4e4d0', strokeW: 3 });
    text(c, `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`, x + w - 6, y + 13.5, { size: 11, align: 'right', color: '#f4e4d0', strokeW: 3, font: FONT_UI });

    // Energieleiste
    const ey = y + h + 10, eh = 12;
    const full = p.energy >= ENERGY.max;
    rr(c, x - 4, ey - 4, w + 8, eh + 8, 5); c.fillStyle = 'rgba(0,0,0,0.6)'; c.fill();
    c.fillStyle = '#1a1008'; c.fillRect(x, ey, w, eh);
    if (full) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 9);
      const fg = c.createLinearGradient(0, ey, 0, ey + eh);
      fg.addColorStop(0, '#fff2a0'); fg.addColorStop(1, '#e0a020');
      c.fillStyle = fg; c.fillRect(x, ey, w, eh);
      c.save(); c.globalCompositeOperation = 'lighter';
      c.shadowColor = 'rgba(255,200,60,0.9)'; c.shadowBlur = 14 + pulse * 10;
      c.strokeStyle = `rgba(255,220,100,${0.5 + 0.5 * pulse})`; c.lineWidth = 2; c.strokeRect(x - 1, ey - 1, w + 2, eh + 2);
      c.restore();
    } else {
      const fg = c.createLinearGradient(0, ey, 0, ey + eh);
      fg.addColorStop(0, '#ff9a3a'); fg.addColorStop(1, '#b8460e');
      c.fillStyle = fg; c.fillRect(x, ey, w * (p.energy / ENERGY.max), eh);
    }
    c.fillStyle = 'rgba(0,0,0,0.5)';
    for (let i = 1; i < 4; i++) c.fillRect(x + (w * i) / 4 - 1, ey, 2, eh);
    c.strokeStyle = '#6a4a20'; c.lineWidth = 1.5; c.strokeRect(x, ey, w, eh);
    if (full && !p.dead) {
      c.save();
      c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 9);
      text(c, tr('hud.whirl'), x, ey + eh + 22, { size: 15, align: 'left', color: '#ffd34a', glow: 'rgba(255,170,40,0.9)', blur: 12 });
      c.restore();
    } else {
      text(c, tr('hud.energy'), x + w + 12, ey + 10, { size: 11, align: 'left', color: '#a08a70', strokeW: 3 });
    }

    // Punkte & Combo
    text(c, fmt(g.score), VIEW_W - 22, 44, { size: 32, align: 'right', color: '#f3e2bc', strokeW: 5 });
    const mult = comboMult(g);
    if (g.comboHits > 0) {
      const mc = mult >= 3.5 ? '#ff4a3a' : mult >= 2.5 ? '#ff9a3a' : mult >= 1.5 ? '#ffd34a' : '#b8a890';
      text(c, tr('hud.combo', { m: fmtDec1(mult) }), VIEW_W - 22, 70, { size: 16 + (mult - 1) * 2.5, align: 'right', color: mc, strokeW: 4 });
      text(c, tr('hud.hits', { n: g.comboHits }), VIEW_W - 22, 88, { size: 11, align: 'right', color: '#8a7f90', strokeW: 3, font: FONT_UI, weight: 600 });
    }
    if (g.highscore > 0) text(c, tr('hud.record', { score: fmt(g.highscore) }), VIEW_W - 22, g.comboHits > 0 ? 104 : 66, { size: 11, align: 'right', color: '#7a6f80', strokeW: 3 });

    // Welle
    text(c, tr('wave.title', { n: g.wave }), VIEW_W / 2, 36, { size: 20, color: g.wave % 5 === 0 ? '#ffb35a' : '#e8d5b0', strokeW: 5 });
    const left = g.queue.length + g.enemies.length;
    text(c, left > 0 ? tr('hud.left', { n: left }) : tr('hud.waveDone'), VIEW_W / 2, 54, { size: 12, color: '#8a7f90', strokeW: 3, font: FONT_UI, weight: 600 });
  }

  function drawBanner(c, b) {
    const k = b.t / b.dur;
    const a = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
    c.save();
    c.globalAlpha = clamp(a, 0, 1);
    const cy = 190;
    const gr = c.createLinearGradient(0, 0, VIEW_W, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.25, 'rgba(0,0,0,0.6)');
    gr.addColorStop(0.75, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, cy - 52, VIEW_W, 94);
    const size = b.clear ? 32 : 46;
    text(c, b.title, VIEW_W / 2, cy, {
      size, weight: 900, font: FONT_TITLE,
      color: b.elite ? '#ffb35a' : b.clear ? '#d8c8a8' : '#ecd9b2',
      glow: 'rgba(200,30,30,0.85)', blur: 20, strokeW: 5,
    });
    c.fillStyle = 'rgba(200,60,40,0.7)';
    c.fillRect(VIEW_W / 2 - 200, cy + 12, 400, 1);
    text(c, b.sub, VIEW_W / 2, cy + 34, { size: 15, color: '#c8b8a0', font: FONT_UI, weight: 600, strokeW: 3 });
    c.restore();
  }

  /* ---------------- Bildschirme ---------------- */
  function overlay(c, col) { c.fillStyle = col; c.fillRect(0, 0, VIEW_W, VIEW_H); }

  function drawTitle(c, g, t) {
    const gr = c.createLinearGradient(0, 0, 0, VIEW_H);
    gr.addColorStop(0, 'rgba(0,0,0,0.65)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = gr; c.fillRect(0, 0, VIEW_W, VIEW_H);

    text(c, 'BAALBARIAN', VIEW_W / 2, 170, { size: 78, weight: 900, font: FONT_TITLE, color: '#efdcb4', glow: 'rgba(200,25,20,0.9)', blur: 28, strokeW: 6 });
    text(c, tr('title.tagline'), VIEW_W / 2, 210, { size: 18, color: '#b8a890', strokeW: 4 });
    c.fillStyle = 'rgba(200,60,40,0.7)'; c.fillRect(VIEW_W / 2 - 160, 228, 320, 1);
    c.save(); c.translate(VIEW_W / 2, 228); c.rotate(Math.PI / 4); c.fillStyle = '#c83a2a'; c.fillRect(-4, -4, 8, 8); c.restore();

    c.save();
    c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4);
    text(c, tr('title.start'), VIEW_W / 2, 290, { size: 24, color: '#ffd9a0', glow: 'rgba(255,120,40,0.6)', blur: 12 });
    c.restore();
    if (g.highscore > 0) {
      text(c, tr('title.record', { score: fmt(g.highscore), wave: g.bestWave }), VIEW_W / 2, 326, { size: 14, color: '#9a8f9f', font: FONT_UI, weight: 600, strokeW: 3 });
    }
    drawStrip(c, VIEW_H - 30, 1);
    const corner = { size: 11, align: 'right', color: '#6a5f70', font: FONT_UI, weight: 600, strokeW: 3 };
    text(c, Sfx.muted ? tr('title.soundOn') : tr('title.soundOff'), VIEW_W - 16, 22, corner);
    text(c, tr('title.lang'), VIEW_W - 16, 38, corner);
    text(c, tr('scores.open'), VIEW_W - 16, 54, corner);
  }

  function wrap(c, str, x, y, maxW, lh) {
    const words = str.split(' ');
    let line = '';
    for (const wd of words) {
      const test = line ? line + ' ' + wd : wd;
      if (c.measureText(test).width > maxW && line) {
        c.fillText(line, x, y); y += lh; line = wd;
      } else line = test;
    }
    if (line) { c.fillText(line, x, y); y += lh; }
    return y;
  }

  function drawControlRows(c, x, y, rowH) {
    for (const [keys, label, sub] of tr('controls.rows')) {
      let kx = x;
      for (const k of keys) kx += drawKey(c, keyLabel(k), kx, y) + 4;
      const tx = x + 110;
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.font = `700 15px ${FONT_HEAD}`; c.fillStyle = '#f0e0c0';
      c.fillText(label, tx, y + 5);
      if (sub) {
        const lw = c.measureText(label).width;
        c.font = `500 12px ${FONT_UI}`; c.fillStyle = '#9a8f9f';
        c.fillText('– ' + sub, tx + lw + 8, y + 5);
      }
      y += rowH;
    }
    return y;
  }

  function drawPanel(c, x, y, w, h) {
    rr(c, x, y, w, h, 10);
    c.fillStyle = 'rgba(10,8,14,0.9)'; c.fill();
    c.strokeStyle = '#5a3a30'; c.lineWidth = 2; c.stroke();
    rr(c, x + 6, y + 6, w - 12, h - 12, 7);
    c.strokeStyle = 'rgba(200,60,40,0.25)'; c.lineWidth = 1; c.stroke();
  }

  function drawControls(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.45)');
    const px = 50, py = 40, pw = VIEW_W - 100, ph = VIEW_H - 80;
    drawPanel(c, px, py, pw, ph);
    text(c, tr('controls.title'), VIEW_W / 2, py + 48, { size: 30, weight: 900, font: FONT_TITLE, color: '#ecd9b2', glow: 'rgba(200,25,20,0.7)', blur: 14 });

    drawControlRows(c, px + 36, py + 100, 38);

    // Taktik-Tipps
    const tx = px + 560, tw = pw - 560 - 30;
    let ty = py + 96;
    text(c, tr('controls.survival'), tx, ty, { size: 15, align: 'left', color: '#ffb35a', stroke: false });
    ty += 26;
    const syms = [['!', '#ffffff'], ['!!', '#ff3a2a'], ['◆', '#ff9a3a'], ['×', '#ffd34a'], ['+', '#7ad07a']];
    const tipTexts = tr('controls.tips');
    for (let i = 0; i < syms.length; i++) {
      const [sym, colr] = syms[i], tip = tipTexts[i];
      text(c, sym, tx + 8, ty, { size: 15, weight: 900, color: colr, strokeW: 3 });
      c.font = `500 13px ${FONT_UI}`; c.fillStyle = '#c8b8a0'; c.textAlign = 'left';
      ty = wrap(c, tip, tx + 26, ty, tw - 26, 18) + 10;
    }

    c.save();
    c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4);
    text(c, tr('controls.start'), VIEW_W / 2, py + ph - 34, { size: 22, color: '#ffd9a0', glow: 'rgba(255,120,40,0.6)', blur: 12 });
    c.restore();
    const prog = clamp(g.stateT / 15, 0, 1);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(VIEW_W / 2 - 120, py + ph - 20, 240, 3);
    c.fillStyle = 'rgba(255,180,90,0.6)'; c.fillRect(VIEW_W / 2 - 120, py + ph - 20, 240 * prog, 3);
  }

  function drawPause(c) {
    overlay(c, 'rgba(0,0,0,0.6)');
    drawPanel(c, VIEW_W / 2 - 280, 70, 560, 400);
    text(c, tr('pause.title'), VIEW_W / 2, 125, { size: 40, weight: 900, font: FONT_TITLE, color: '#ecd9b2', glow: 'rgba(200,25,20,0.7)', blur: 14 });
    drawControlRows(c, VIEW_W / 2 - 240, 170, 32);
    text(c, tr('pause.resume'), VIEW_W / 2, 446, { size: 16, color: '#ffd9a0' });
  }

  function drawGameOver(c, g, t) {
    const k = clamp(g.stateT / 0.8, 0, 1);
    c.save();
    c.globalAlpha = k;
    overlay(c, 'rgba(14,0,2,0.8)');
    text(c, tr('over.title'), VIEW_W / 2, 150, { size: 54, weight: 900, font: FONT_TITLE, color: '#d0402e', glow: 'rgba(255,20,10,0.7)', blur: 24, strokeW: 6 });
    text(c, tr('over.score'), VIEW_W / 2, 210, { size: 14, color: '#9a8f9f', strokeW: 3 });
    text(c, fmt(g.score), VIEW_W / 2, 256, { size: 48, color: '#f3e2bc', strokeW: 6 });
    if (g.newRecord) {
      c.save();
      c.globalAlpha = k * (0.6 + 0.4 * Math.sin(t * 6));
      text(c, tr('over.newRecord'), VIEW_W / 2, 296, { size: 22, color: '#ffd34a', glow: 'rgba(255,170,40,0.9)', blur: 16 });
      c.restore();
    } else {
      text(c, tr('over.record', { score: fmt(g.highscore) }), VIEW_W / 2, 294, { size: 16, color: '#b8a890', strokeW: 3 });
    }
    const stats = tr('over.stats', { wave: g.wave, kills: g.kills, combo: fmtDec1(g.bestMult), perfect: g.perfectBlocks });
    text(c, stats, VIEW_W / 2, 336, { size: 14, color: '#c8b8a0', font: FONT_UI, weight: 600, strokeW: 3 });
    if (g.entry) {
      drawNameEntry(c, g, t, k);
    } else if (g.stateT > 0.8) {
      text(c, tr('scores.open'), VIEW_W / 2, 440, { size: 14, color: '#9a8f9f', font: FONT_UI, weight: 600, strokeW: 3 });
      c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4);
      text(c, tr('over.retry'), VIEW_W / 2, 400, { size: 24, color: '#ffd9a0', glow: 'rgba(255,120,40,0.6)', blur: 12 });
    }
    c.restore();
  }

  // Namenseingabe für die Ruhmeshalle (im Game-Over-Bild)
  function drawNameEntry(c, g, t, k) {
    const active = g.stateT > 0.8;
    text(c, tr('over.qualified', { rank: g.entry.rank }), VIEW_W / 2, 382, { size: 18, color: '#ffd34a', glow: 'rgba(255,170,40,0.7)', blur: 12, strokeW: 4 });
    const bw = 340, bh = 42, bx = VIEW_W / 2 - bw / 2, by = 398;
    rr(c, bx, by, bw, bh, 7);
    c.fillStyle = 'rgba(10,8,14,0.92)'; c.fill();
    c.strokeStyle = active ? `rgba(255,180,90,${0.55 + 0.35 * Math.sin(t * 4)})` : '#5a3a30';
    c.lineWidth = 2; c.stroke();
    const name = g.entry.name;
    const cy = by + bh / 2 + 8;
    if (name) text(c, name, VIEW_W / 2, cy, { size: 22, color: '#f3e2bc', stroke: false });
    else text(c, tr('scores.anon'), VIEW_W / 2, cy, { size: 22, color: 'rgba(200,184,160,0.3)', stroke: false });
    if (active && Math.sin(t * 7) > 0) {
      c.font = `700 22px ${FONT_HEAD}`;
      // Cursor hinter dem Namen; bei leerem Feld vor dem Platzhalter
      const cx = name
        ? VIEW_W / 2 + c.measureText(name).width / 2 + 3
        : VIEW_W / 2 - c.measureText(tr('scores.anon')).width / 2 - 6;
      c.fillStyle = '#ffd9a0';
      c.fillRect(cx, by + 10, 2, bh - 20);
    }
    if (active) {
      c.globalAlpha = k;
      text(c, tr('over.nameHint'), VIEW_W / 2, by + bh + 28, { size: 13, color: '#b8a890', font: FONT_UI, weight: 600, strokeW: 3 });
    }
  }

  function drawScores(c, g, t) {
    overlay(c, 'rgba(0,0,0,0.55)');
    const pw = 720, ph = 470, px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
    drawPanel(c, px, py, pw, ph);
    text(c, tr('scores.title'), VIEW_W / 2, py + 52, { size: 32, weight: 900, font: FONT_TITLE, color: '#ecd9b2', glow: 'rgba(200,25,20,0.7)', blur: 14 });
    c.fillStyle = 'rgba(200,60,40,0.7)'; c.fillRect(VIEW_W / 2 - 140, py + 66, 280, 1);

    // Spalten: Platz | Name | Punkte | Welle | Datum
    const colRank = px + 70, colName = px + 96, colScore = px + 450, colWave = px + 540, colDate = px + pw - 50;
    const head = { size: 11, color: '#8a7f90', font: FONT_UI, weight: 700, strokeW: 3 };
    const hy = py + 98;
    text(c, tr('scores.col.rank'), colRank, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.name'), colName, hy, { ...head, align: 'left' });
    text(c, tr('scores.col.score'), colScore, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.wave'), colWave, hy, { ...head, align: 'right' });
    text(c, tr('scores.col.date'), colDate, hy, { ...head, align: 'right' });
    c.fillStyle = 'rgba(200,184,160,0.15)'; c.fillRect(px + 40, hy + 8, pw - 80, 1);

    const list = Scores.list;
    const rowH = 27, y0 = hy + 32;
    if (!list.length) {
      text(c, tr('scores.empty'), VIEW_W / 2, y0 + rowH * 4, { size: 18, color: '#9a8f9f', strokeW: 3 });
    }
    const medal = ['#ffd34a', '#d8d8e0', '#d08a50'];
    list.forEach((e, i) => {
      const y = y0 + i * rowH;
      const isNew = i === g.newRank;
      if (isNew) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        rr(c, px + 36, y - 19, pw - 72, rowH - 2, 5);
        c.fillStyle = `rgba(255,150,60,${0.12 + 0.12 * pulse})`; c.fill();
        c.strokeStyle = `rgba(255,190,100,${0.4 + 0.4 * pulse})`; c.lineWidth = 1; c.stroke();
      } else if (i % 2 === 0) {
        c.fillStyle = 'rgba(255,255,255,0.03)'; c.fillRect(px + 36, y - 19, pw - 72, rowH - 2);
      }
      const col = isNew ? '#ffd9a0' : i < 3 ? medal[i] : '#c8b8a0';
      const row = { size: 16, color: col, strokeW: 3 };
      text(c, fmtInt(i + 1), colRank, y, { ...row, align: 'right' });
      if (e.name) text(c, e.name, colName, y, { ...row, align: 'left' });
      else text(c, tr('scores.anon'), colName, y, { ...row, align: 'left', color: 'rgba(200,184,160,0.45)' });
      text(c, fmtInt(e.score), colScore, y, { ...row, align: 'right' });
      const small = { size: 13, color: isNew ? '#ffd9a0' : '#9a8f9f', font: FONT_UI, weight: 600, strokeW: 3, align: 'right' };
      text(c, e.wave === null ? '–' : fmtInt(e.wave), colWave, y, small);
      text(c, fmtDate(e.date), colDate, y, small);
    });

    text(c, tr('scores.keys'), VIEW_W / 2, py + ph - 22, { size: 12, color: '#8a7f90', font: FONT_UI, weight: 600, strokeW: 3 });
    c.save();
    c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4);
    text(c, g.scoresFrom === 'GAME_OVER' ? tr('over.retry') : tr('scores.back'), VIEW_W / 2, py + ph - 48, { size: 20, color: '#ffd9a0', glow: 'rgba(255,120,40,0.6)', blur: 12 });
    c.restore();
  }

  /* ---------------- Hauptzeichnung ---------------- */
  function draw(g, c) {
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    const t = g.time;
    const camX = g.cam.x;
    const sx = g.shake ? (Math.random() * 2 - 1) * g.shake : 0;
    const sy = g.shake ? (Math.random() * 2 - 1) * g.shake * 0.6 : 0;
    const p = g.player;

    // Hintergrund-Ebenen (Parallax)
    c.drawImage(L.sky.c, 0, 0, VIEW_W, VIEW_H);
    c.save();
    c.translate(sx * 0.3, sy * 0.3);
    c.drawImage(L.mountains.c, -camX * PAR_MOUNT, 0, L.mountains.w, VIEW_H);
    drawFog(c, t, camX, 0.3, GROUND_Y - 120, 0.14, 5);
    c.drawImage(L.ruins.c, -camX * PAR_RUINS, 0, L.ruins.w, VIEW_H);
    c.restore();
    drawFog(c, t, camX, 0.7, GROUND_Y - 50, 0.1, 6);

    // Spielebene
    c.save();
    c.translate(-camX + sx, sy);
    c.drawImage(L.ground.c, 0, GROUND_Y, ARENA_W, VIEW_H - GROUND_Y);
    drawTorches(c, t, camX);
    drawPortals(c, g);
    for (const e of g.enemies) if (e.x > camX - 150 && e.x < camX + VIEW_W + 150) drawEnemy(c, e, t);
    drawPlayer(c, p, t);
    drawArrows(c, g);
    drawParticles(c, g);
    drawLights(c, g, t);
    for (const e of g.enemies) drawEnemyOverlay(c, e, t);
    drawTexts(c, g);
    c.restore();

    // Vordergrund
    drawFog(c, t * 1.4, camX, 1.1, GROUND_Y - 10, 0.05, 4);
    drawBranches(c, camX);
    c.drawImage(L.vignette.c, 0, 0, VIEW_W, VIEW_H);

    if (g.state === 'PLAYING' || g.state === 'PAUSED') {
      if (p.hp / p.maxHp < 0.3 && !p.dead) {
        c.save(); c.globalAlpha = 0.22 + 0.12 * Math.sin(t * 5);
        c.drawImage(L.red.c, 0, 0, VIEW_W, VIEW_H); c.restore();
      }
    }
    if (g.hurtFlash > 0) {
      c.save(); c.globalAlpha = Math.min(1, g.hurtFlash * 1.6);
      c.drawImage(L.red.c, 0, 0, VIEW_W, VIEW_H); c.restore();
    }

    // Oberfläche
    switch (g.state) {
      case 'TITLE': drawTitle(c, g, t); break;
      case 'CONTROLS': drawControls(c, g, t); break;
      case 'PLAYING':
        drawHUD(c, g, t);
        if (g.banners.length) drawBanner(c, g.banners[0]);
        drawStrip(c, VIEW_H - 24, g.showHelp ? 1 : clamp(g.hintT, 0, 1));
        break;
      case 'PAUSED':
        drawHUD(c, g, t);
        drawPause(c);
        break;
      case 'GAME_OVER':
        drawGameOver(c, g, t);
        break;
      case 'SCORES':
        drawScores(c, g, t);
        break;
    }

    if (g.toast) {
      c.save(); c.globalAlpha = clamp(g.toast.t * 2, 0, 1);
      // über der Tastenleiste, falls diese sichtbar ist
      const stripOn = g.state === 'TITLE' || (g.state === 'PLAYING' && (g.showHelp || g.hintT > 0));
      text(c, g.toast.text, VIEW_W - 20, stripOn ? VIEW_H - 62 : VIEW_H - 20, { size: 13, align: 'right', color: '#c8b8a0', font: FONT_UI, weight: 600, strokeW: 3 });
      c.restore();
    }
  }

  return { setScale, draw };
})();
