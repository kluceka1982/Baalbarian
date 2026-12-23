'use strict';

/* =========================================================
   Sprite-Pakete für file:// erzeugen: node tools/sprite-pack.js

   Per Doppelklick (file://) sperrt der Browser jedes Canvas, auf das
   eine Bilddatei gezeichnet wurde; WebGL (js/gl.js) nimmt es dann nicht
   als Textur an. data:-URIs sind davon ausgenommen. Deshalb liegt jede
   Figur zusätzlich als Skript in assets/sprites/data/<typ>.js, das nur
   per file:// geladen wird (js/sprites.js).

   Quelle sind die PNG-Dateien selbst, nicht der Generator – von Hand
   bearbeitete Bögen bleiben erhalten. Nach jeder Änderung an einem
   Bogen erneut ausführen; geschrieben wird nur, was sich geändert hat.
   ========================================================= */

const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'assets', 'sprites');
const OUT = path.join(DIR, 'data');

const manifest = new Function(fs.readFileSync(path.join(DIR, 'manifest.js'), 'utf8') + '\nreturn SPRITE_MANIFEST;')();
fs.mkdirSync(OUT, { recursive: true });

let written = 0, bytes = 0, missing = 0;
for (const [type, m] of Object.entries(manifest)) {
  const rows = [];
  for (const file of new Set([m.sheet, ...Object.values(m.variants || {})])) {
    const src = path.join(DIR, file);
    if (!fs.existsSync(src)) { console.warn(`${file} fehlt – nicht im Paket ${type}.js`); missing++; continue; }
    rows.push(`  '${file}': 'data:image/png;base64,${fs.readFileSync(src).toString('base64')}',`);
  }
  const text = `// Erzeugt von tools/sprite-pack.js – nicht von Hand ändern\nSPRITE_DATA.${type} = {\n${rows.join('\n')}\n};\n`;
  bytes += text.length;
  const out = path.join(OUT, type + '.js');
  // Zeilenenden ignorieren: git legt die Dateien unter Windows mit CRLF ab
  if (fs.existsSync(out) && fs.readFileSync(out, 'utf8').replace(/\r\n/g, '\n') === text) continue;
  fs.writeFileSync(out, text);
  written++;
}
// Pakete von Figuren, die es nicht mehr gibt
let removed = 0;
for (const f of fs.readdirSync(OUT)) {
  if (f.endsWith('.js') && !manifest[f.slice(0, -3)]) { fs.unlinkSync(path.join(OUT, f)); removed++; }
}
console.log(`${Object.keys(manifest).length} Pakete, ${(bytes / 1048576).toFixed(1)} MB: ${written} geschrieben, ${removed} entfernt, ${missing} Bögen fehlen`);
process.exitCode = missing ? 1 : 0;
