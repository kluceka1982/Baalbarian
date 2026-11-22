// Baalbarian – Icon-Generator
// Erzeugt das Programm-Icon (Hörnerhelm mit glühenden Augen, Schwert dahinter, roter Schein)
// als Pixel-Art und schreibt es nach assets/icon/:
//   baalbarian.ico      – Windows-Icon (16, 24, 32, 48, 64, 128 px als Bitmap, 256 px als PNG)
//   baalbarian-256.png  – große Fassung (Favicon / Vorschau)
//   favicon-32.png      – kleine Fassung
// Aufruf (im Projektordner):  node tools/icon-generator.js
// Keine Abhängigkeiten – nur Node-Bordmittel (zlib, fs).

'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Farben (angelehnt an ICON_PAL / INK in js/render.js)
const PAL = {
  k: '#06040a',                                   // Kontur (INK)
  w: '#ffffff', s: '#c8ccd8', S: '#7a8090', D: '#4a4e5c',   // Stahl
  e: '#e8e0c8', E: '#a89e88', n: '#6a5e48',       // Horn
  y: '#ffd34a', o: '#b07a28', Y: '#fff0a0',       // Bronze / Gold
  R: '#ff5a3a', r: '#a8241a', x: '#160a10',       // Augenglut, Gesichtsschatten
  B: '#d08a40', b: '#9a5e2a', m: '#5a3418',       // Bart
  g: '#5a3a20',                                   // Griff
  f: '#ff9a3a', F: '#ffe080',                     // Glutfunken
};
const BG = { edge: '#3a1418', base: '#0c0810', g1: '#1e070b', g2: '#36090d', g3: '#640e10' };

// ---------- Motiv-Raster ----------
function grid(n) { return Array.from({ length: n }, () => Array(n).fill('.')); }
function put(m, x, y, ch) { if (y >= 0 && y < m.length && x >= 0 && x < m.length) m[y][x] = ch; }
function span(m, y, x0, x1, fn) { for (let x = x0; x <= x1; x++) put(m, x, y, typeof fn === 'function' ? fn(x, x0, x1) : fn); }
// Horn: außen hell, Mitte mittel, innen/unten dunkel – links gezeichnet, rechts gespiegelt
function horn(m, rows) {
  const n = m.length;
  for (const [y, x0, x1] of rows) {
    for (let x = x0; x <= x1; x++) {
      const ch = x === x0 ? 'e' : x === x1 && x1 > x0 ? 'n' : 'E';
      put(m, x, y, ch);
      put(m, n - 1 - x, y, ch);
    }
  }
}
function beardShade(x, y, x0, x1) {
  if (x === x1) return 'm';
  if (x === x0 || y >= 26) return 'b';
  return (x + (y >> 2)) % 3 === 1 ? 'B' : 'b';      // senkrechte Strähnen
}

function motif32() {
  const m = grid(32);
  // Klinge (hinter dem Helm, ragt zwischen den Hörnern heraus)
  span(m, 1, 15, 16, (x) => (x === 15 ? 'w' : 's'));
  for (let y = 2; y <= 5; y++) span(m, y, 14, 17, (x) => ({ 14: 'S', 15: 'w', 16: 's', 17: 'D' })[x]);
  span(m, 6, 14, 17, 'k');                              // Kante, wo die Klinge hinter der Kuppel verschwindet
  // Parierstange, Griff, Knauf (unter dem Bart)
  span(m, 27, 10, 21, (x, a, b) => (x === a || x === b ? 'o' : 'y'));
  span(m, 28, 11, 20, 'o');
  span(m, 29, 15, 16, 'g');
  span(m, 30, 14, 17, (x) => (x === 14 ? 'Y' : 'y'));
  // Hörner
  horn(m, [[2, 4, 4], [3, 3, 4], [4, 2, 4], [5, 2, 4], [6, 2, 5], [7, 2, 5], [8, 3, 6], [9, 3, 7], [10, 4, 8], [11, 5, 9], [12, 7, 9]]);
  // Helmkuppel
  const dome = [[7, 12, 19], [8, 10, 21], [9, 9, 22], [10, 9, 22], [11, 8, 23], [12, 8, 23], [13, 8, 23]];
  for (const [y, x0, x1] of dome) {
    span(m, y, x0, x1, (x) => {
      if (x === 15) return 'w';                         // Grat
      if (x === 16) return 's';
      if (x >= x1 - 1) return 'D';
      if (x > 16) return 'S';
      return y === 13 ? 'S' : 's';
    });
  }
  put(m, 12, 8, 'w'); put(m, 11, 9, 'w'); put(m, 10, 10, 'w'); put(m, 11, 10, 'w');   // Glanzlicht
  // Stirnband (Bronze) mit Nieten
  span(m, 14, 7, 24, (x) => (x >= 23 ? 'o' : 'y'));
  span(m, 15, 7, 24, 'o');
  for (const x of [10, 13, 18, 21]) put(m, x, 15, 'Y');
  // Gesicht: Wangenschutz, Schatten, Nasenschutz, glühende Augen
  for (let y = 16; y <= 19; y++) {
    const l0 = y === 19 ? 9 : 8, r1 = y === 19 ? 22 : 23;
    span(m, y, l0, 10, (x) => (x === 10 ? 'S' : 's'));
    span(m, y, 11, 20, 'x');
    span(m, y, 21, r1, (x) => (x === r1 ? 'D' : 'S'));
  }
  for (let y = 16; y <= 20; y++) { put(m, 15, y, 's'); put(m, 16, y, 'S'); }
  for (const [ex, cx] of [[11, 12], [18, 19]]) {
    put(m, ex, 17, 'R'); put(m, cx, 17, 'Y'); put(m, ex + 2, 17, 'R');
    put(m, cx, 16, 'r'); put(m, cx, 18, 'r');
  }
  // Bart
  const beard = [[20, 9, 22], [21, 9, 22], [22, 10, 21], [23, 10, 21], [24, 11, 20], [25, 12, 19], [26, 13, 18], [27, 14, 17]];
  for (const [y, x0, x1] of beard) span(m, y, x0, x1, (x) => beardShade(x, y, x0, x1));
  span(m, 20, 11, 20, (x) => (x === 15 ? 's' : x === 16 ? 'S' : 'B'));   // Schnurrbart + Spitze des Nasenschutzes
  span(m, 21, 14, 17, 'x');                                               // Mund
  return m;
}

function motif16() {
  const m = grid(16);
  for (let y = 1; y <= 3; y++) { put(m, 7, y, 'w'); put(m, 8, y, 's'); }
  span(m, 4, 7, 8, 'k');
  span(m, 13, 3, 12, (x, a, b) => (x === a || x === b ? 'o' : 'y'));
  span(m, 14, 7, 8, 'g');
  horn(m, [[2, 2, 2], [3, 1, 2], [4, 1, 2], [5, 1, 3], [6, 2, 4], [7, 3, 4]]);
  for (const [y, x0, x1] of [[5, 6, 9], [6, 5, 10], [7, 4, 11]]) {
    span(m, y, x0, x1, (x) => (x === 7 ? 'w' : x === x1 ? 'D' : x > 7 ? 'S' : 's'));
  }
  put(m, 5, 6, 'w');
  span(m, 8, 4, 11, (x) => (x === 6 || x === 9 ? 'Y' : 'y'));
  span(m, 9, 4, 11, (x) => ({ 4: 's', 5: 'R', 6: 'R', 7: 's', 8: 'S', 9: 'R', 10: 'R', 11: 'S' })[x]);
  span(m, 10, 4, 11, (x) => ({ 4: 's', 7: 's', 8: 'S', 11: 'D' })[x] || 'x');
  span(m, 11, 4, 11, (x) => (x === 11 ? 'm' : x === 7 || x === 8 ? 'x' : 'B'));
  span(m, 12, 5, 10, (x) => (x === 10 ? 'm' : x % 2 ? 'b' : 'B'));
  span(m, 13, 6, 9, (x) => (x === 9 ? 'm' : 'b'));
  return m;
}

// Kontur: jedes Hintergrundfeld neben dem Motiv wird INK
function outline(m) {
  const n = m.length, out = m.map((r) => r.slice());
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x] !== '.') continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (m[y + dy] || [])[x + dx] && m[y + dy][x + dx] !== '.');
    if (nb) out[y][x] = 'k';
  }
  return out;
}

// Hintergrund: abgerundetes Quadrat, gestufter roter Schein, Glutfunken
function background(n, radius, cx, cy, rings, embers) {
  const px = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const qx = Math.max(radius - x, x - (n - 1 - radius), 0), qy = Math.max(radius - y, y - (n - 1 - radius), 0);
    const cd = Math.hypot(qx, qy);
    if (cd > radius + 0.25) { px.push(null); continue; }
    if (cd > radius - 0.75 || x === 0 || y === 0 || x === n - 1 || y === n - 1) { px.push(BG.edge); continue; }
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    px.push(d < rings[2] ? BG.g3 : d < rings[1] ? BG.g2 : d < rings[0] ? BG.g1 : BG.base);
  }
  for (const [x, y, ch] of embers) px[y * n + x] = PAL[ch];
  return px;
}

function compose(m, bg) {
  const n = m.length;
  return bg.map((c, i) => {
    const ch = m[Math.floor(i / n)][i % n];
    return ch === '.' ? c : PAL[ch];
  });
}

function hexToRgba(h) {
  if (!h) return [0, 0, 0, 0];
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
}

// Nearest-Neighbor-Vergrößerung um ganzzahligen Faktor → RGBA-Puffer
function scale(px, n, f) {
  const size = n * f, buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b, a] = hexToRgba(px[Math.floor(y / f) * n + Math.floor(x / f)]);
    buf.set([r, g, b, a], (y * size + x) * 4);
  }
  return { size, buf };
}
// Mittelwert-Verkleinerung um ganzzahligen Faktor (für 24 px)
function shrink(img, f) {
  const size = img.size / f, buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) {
      const o = ((y * f + j) * img.size + x * f + i) * 4, al = img.buf[o + 3];
      r += img.buf[o] * al; g += img.buf[o + 1] * al; b += img.buf[o + 2] * al; a += al;
    }
    const o = (y * size + x) * 4;
    if (a) buf.set([Math.round(r / a), Math.round(g / a), Math.round(b / a), Math.round(a / (f * f))], o);
  }
  return { size, buf };
}

// ---------- PNG / ICO ----------
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png({ size, buf }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;                              // 8 Bit, RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) buf.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}
// Klassischer ICO-Eintrag (32-Bit-DIB + AND-Maske) – für alle Größen unter 256 px,
// damit auch ältere Leser (z. B. .NET System.Drawing) sie sicher öffnen
function dib({ size, buf }) {
  const hdr = Buffer.alloc(40);
  hdr.writeUInt32LE(40, 0); hdr.writeInt32LE(size, 4); hdr.writeInt32LE(size * 2, 8);
  hdr.writeUInt16LE(1, 12); hdr.writeUInt16LE(32, 14);
  const pixels = Buffer.alloc(size * size * 4), maskRow = Math.ceil(size / 32) * 4, mask = Buffer.alloc(maskRow * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const src = (y * size + x) * 4, dst = ((size - 1 - y) * size + x) * 4;   // von unten nach oben, BGRA
    pixels[dst] = buf[src + 2]; pixels[dst + 1] = buf[src + 1]; pixels[dst + 2] = buf[src]; pixels[dst + 3] = buf[src + 3];
    if (!buf[src + 3]) mask[(size - 1 - y) * maskRow + (x >> 3)] |= 0x80 >> (x & 7);
  }
  hdr.writeUInt32LE(pixels.length + mask.length, 20);
  return Buffer.concat([hdr, pixels, mask]);
}
function ico(images) {
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  const pngs = images.map((img) => (img.size >= 256 ? png(img) : dib(img))), dir = Buffer.alloc(16 * images.length);
  let offset = 6 + dir.length;
  images.forEach((img, i) => {
    const o = i * 16;
    dir[o] = img.size >= 256 ? 0 : img.size; dir[o + 1] = img.size >= 256 ? 0 : img.size;
    dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(pngs[i].length, o + 8); dir.writeUInt32LE(offset, o + 12);
    offset += pngs[i].length;
  });
  return Buffer.concat([head, dir, ...pngs]);
}

// ---------- Ausgabe ----------
const EMBERS32 = [[4, 23, 'f'], [27, 21, 'f'], [25, 27, 'F'], [6, 27, 'F'], [26, 9, 'f']];
const EMBERS16 = [[2, 12, 'f'], [13, 11, 'f']];
const art32 = compose(outline(motif32()), background(32, 4, 16, 14, [14.5, 12, 9.5], EMBERS32));
const art16 = compose(outline(motif16()), background(16, 2, 8, 7.5, [7.5, 6, 4.5], EMBERS16));

const sizes = [
  scale(art16, 16, 1),
  shrink(scale(art32, 32, 3), 4),   // 24 px
  scale(art32, 32, 1),
  scale(art16, 16, 3),              // 48 px – klar aus der 16er-Fassung
  scale(art32, 32, 2),
  scale(art32, 32, 4),
  scale(art32, 32, 8),
];

const outDir = path.join(__dirname, '..', 'assets', 'icon');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'baalbarian.ico'), ico(sizes));
fs.writeFileSync(path.join(outDir, 'baalbarian-256.png'), png(sizes[6]));
fs.writeFileSync(path.join(outDir, 'favicon-32.png'), png(sizes[2]));
console.log('Icon geschrieben nach', outDir, '–', sizes.map((s) => s.size).join(', '), 'px');

// Optional: Vorschaubogen aller Größen, je auf 128 px hochgezogen (node tools/icon-generator.js --preview datei.png)
const pi = process.argv.indexOf('--preview');
if (pi > 0 && process.argv[pi + 1]) {
  const cell = 128, pad = 8, w = sizes.length * (cell + pad) + pad, h = cell + pad * 2;
  const sheet = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) sheet.set([40, 44, 52, 255], i * 4);
  sizes.forEach((img, k) => {
    const ox = pad + k * (cell + pad);
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const o = (Math.floor(y * img.size / cell) * img.size + Math.floor(x * img.size / cell)) * 4;
      if (img.buf[o + 3]) img.buf.copy(sheet, ((pad + y) * w + ox + x) * 4, o, o + 4);
    }
  });
  // PNG mit nicht quadratischer Größe: IHDR direkt bauen
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) sheet.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  fs.writeFileSync(process.argv[pi + 1], Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]));
}
