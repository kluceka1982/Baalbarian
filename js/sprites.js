'use strict';

/* =========================================================
   Sprite-Lader: Pixel-Sprites aus assets/sprites/ (PNG-Bögen).
   Aufbau der Bögen beschreibt assets/sprites/manifest.js
   (SPRITE_MANIFEST). Neu erzeugen: tools/sprite-export.html.

   Läuft auch per file://: Bilder werden nur gezeichnet, nie
   ausgelesen (sonst „tainted canvas“). Gespiegelte Bilder und die
   weiße Treffer-Silhouette entstehen daher per Zeichnen/Compositing.
   Für die WebGL-Schicht (js/gl.js) kommen die Bögen per file:// aus
   den Paketen in assets/sprites/data/ (data:-URIs, erzeugt mit
   node tools/sprite-pack.js), sonst immer aus den PNG-Dateien.
   Farbvarianten (Champion, Zorn, glühende Klinge) sind eigene Bögen;
   fehlt einer, gilt der normale.
   ========================================================= */

const SPRITE_DATA = {};       // Pakete tragen sich hier ein: Typ → { Datei → data:-URI }

const Sprites = (() => {
  const BASE = 'assets/sprites/';
  const PACKED = Gfx.packed;
  const sheets = {};          // type → { m, frames: { name → { pal: { variante → [normal, gespiegelt] }, white } } }
  let pending = 0;
  let count = 0, cutN = 0;    // Bögen insgesamt / fertig (Ladebildschirm)
  let ready = false;
  let locked = false;         // per file:// aus einer PNG-Datei geladen: WebGL lehnt das Bild ab

  function canvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return cv;
  }

  // Zelle aus dem Bogen schneiden: normal + gespiegelt
  function cut(img, m, i) {
    const [cw, ch] = m.cell;
    const sx = (i % m.cols) * cw, sy = Math.floor(i / m.cols) * ch;
    const a = canvas(cw, ch), b = canvas(cw, ch);
    a.getContext('2d').drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);
    const bc = b.getContext('2d');
    bc.translate(cw, 0); bc.scale(-1, 1);
    bc.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);
    return [a, b];
  }

  // weiße Silhouette (Treffer-Blitz) ohne Pixel auszulesen
  function white(src) {
    const cv = canvas(src.width, src.height), c = cv.getContext('2d');
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  }

  // Aschegänger (Aschenacht): entsättigt und fahl – nur per Compositing (Sättigung 0), ohne Pixel auszulesen
  function ash(src) {
    const cv = canvas(src.width, src.height), c = cv.getContext('2d');
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = '#808080';
    c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(190,180,176,0.28)';
    c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(src, 0, 0);
    return cv;
  }

  // Schattenbarbar (Baals Traum): fast schwarz, nur ein Hauch der Zeichnung bleibt (shadow);
  // dazu eine tiefrote Silhouette (shadowRim), die um ihn herum als Umriss gezeichnet wird
  function shade(src) {
    const cv = canvas(src.width, src.height), c = cv.getContext('2d');
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(12,4,10,0.86)';
    c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  }
  function rim(src) {
    const cv = canvas(src.width, src.height), c = cv.getContext('2d');
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#8a0c1e';
    c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  }

  function addSheet(type, pal, img) {
    const S = sheets[type], m = S.m;
    const need = [m.cols * m.cell[0], Math.ceil(m.frames.length / m.cols) * m.cell[1]];
    if (img.width < need[0] || img.height < need[1]) {
      console.warn(`[sprites] ${type}: Bogen ist ${img.width}×${img.height}, erwartet mindestens ${need[0]}×${need[1]} (siehe manifest.js)`);
    }
    m.frames.forEach((name, i) => {
      const f = S.frames[name] || (S.frames[name] = { pal: {}, white: null });
      f.pal[pal] = cut(img, m, i);
      if (pal === 'normal') f.white = f.pal.normal.map(white);
    });
  }

  // Bögen nacheinander mit Pausen zerschneiden: Alle auf einmal stauen sich auf der Grafikkarte, und das Ladebild steht still
  const queue = [];
  function cutLater(job) { if (queue.push(job) === 1) setTimeout(cutNext, 0); }
  function cutNext() {
    queue[0]();
    queue.shift();
    if (queue.length) setTimeout(cutNext, 4);
  }

  // Höchstens LOAD_MAX Bögen zugleich anfordern: Rund 200 Anfragen auf einmal weist der Server teilweise ab.
  // Schlägt eine fehl, folgen nach je einer Pause (ms) bis zu drei neue Versuche; erst dann gilt der Bogen als fehlend
  const LOAD_MAX = 16, RETRY = [400, 1200, 3000];
  const waiting = [];
  let active = 0;
  function pump() {
    while (active < LOAD_MAX && waiting.length) { active++; waiting.shift()(); }
  }
  function fetchSheet(src, ok, fail, tries = 0) {
    waiting.push(() => {
      const img = new Image();
      img.onload = () => { active--; pump(); ok(img); };
      img.onerror = () => {
        active--;
        if (!PACKED && tries < RETRY.length) setTimeout(() => fetchSheet(src, ok, fail, tries + 1), RETRY[tries]);
        else fail();
        pump();
      };
      img.src = src;
    });
    pump();
  }

  function loadSheet(type, pal, file, required, pack) {
    pending++;
    const data = pack && pack[file];
    fetchSheet(data || BASE + file, (img) => cutLater(() => {
      if (PACKED && !data) locked = true;
      addSheet(type, pal, img);
      cutN++;
      done();
    }), () => {
      if (required) console.error(`[sprites] ${BASE}${file} fehlt – ${type} wird nicht gezeichnet`);
      else console.warn(`[sprites] ${BASE}${file} fehlt – ${type} nutzt die normalen Farben`);
      cutN++;
      done();
    });
  }

  function done() { if (--pending === 0) ready = true; }

  function load() {
    if (typeof SPRITE_MANIFEST === 'undefined') { console.error('[sprites] assets/sprites/manifest.js fehlt'); return; }
    for (const [type, m] of Object.entries(SPRITE_MANIFEST)) {
      sheets[type] = { m, frames: {} };
      count += 1 + Object.keys(m.variants || {}).length;
      const all = () => {
        loadSheet(type, 'normal', m.sheet, true, SPRITE_DATA[type]);
        for (const [v, file] of Object.entries(m.variants || {})) loadSheet(type, v, file, false, SPRITE_DATA[type]);
        delete SPRITE_DATA[type];
      };
      if (!PACKED) { all(); continue; }
      pending++;
      const s = document.createElement('script');
      s.onload = s.onerror = () => { all(); done(); };   // ohne Paket: PNG-Dateien
      s.src = BASE + 'data/' + type + '.js';
      document.head.appendChild(s);
    }
  }

  // Dev-Modus über http: Pakete melden, die nicht mehr zu ihren PNG-Dateien passen (per file:// ist kein Vergleich möglich)
  async function checkPacks() {
    const read = (url, as) => fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r[as]() : null));
    const uri = (blob) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); });
    const stale = [];
    await Promise.all(Object.entries(SPRITE_MANIFEST).map(async ([type, m]) => {
      const pack = await read(BASE + 'data/' + type + '.js', 'text');
      for (const file of [m.sheet, ...Object.values(m.variants || {})]) {
        const png = await read(BASE + file, 'blob');
        if (png && !(pack || '').includes(`'${file}': '${await uri(png)}'`)) { stale.push(type); return; }
      }
    }));
    if (stale.length) console.warn(`[sprites] Pakete veraltet: ${stale.sort().join(', ')} – neu erzeugen mit node tools/sprite-pack.js`);
  }
  // nach dem Backen (Render.warmSteps), damit die Prüfung das Laden nicht bremst
  function check() {
    if (Dev.on && location.protocol !== 'file:') checkPacks().catch((e) => console.warn('[sprites] Pakete nicht geprüft: ' + e.message));
  }

  /**
   * Bild holen: { cv, ax, ay } – ax/ay = Fußpunkt im Bild (Bodenzeile).
   * o: { flip (nach links), pal ('normal' | Variante), white (Treffer-Blitz) }
   * Gibt null zurück, solange der Bogen noch lädt oder fehlt.
   */
  function get(type, frame, o = {}) {
    const S = sheets[type], f = S && S.frames[frame];
    if (!f || !f.pal.normal) return null;
    const i = o.flip ? 1 : 0;
    // abgeleitete Färbungen (erst bei Bedarf erzeugt); base = Ausgangsbogen, z. B. 'marked' für den Schatten eines Gezeichneten
    const b = o.base && f.pal[o.base] ? o.base : 'normal', key = b === 'normal' ? o.pal : o.pal + ':' + b;
    const DERIVE = { ash, shadow: shade, shadowRim: rim };
    if (DERIVE[o.pal] && !f.pal[key]) f.pal[key] = f.pal[b].map(DERIVE[o.pal]);
    const cv = o.white ? f.white[i] : (f.pal[DERIVE[o.pal] ? key : o.pal] || f.pal.normal)[i];
    const [fx, fy] = S.m.foot;
    return { cv, ax: o.flip ? S.m.cell[0] - 1 - fx : fx, ay: fy };
  }

  const has = (type, frame) => !!(sheets[type] && sheets[type].frames[frame]);
  const names = (type) => (sheets[type] ? sheets[type].m.frames.slice() : []);

  load();
  return { get, has, names, check, get ready() { return ready; }, get loaded() { return count ? cutN / count : 1; }, get locked() { return locked; } };
})();
