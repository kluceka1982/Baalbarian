'use strict';
/* =========================================================
   Gemeinsame Bausteine der Export-Werkzeuge (music-export.html, sfx-export.html):
   WAV, OGG/Opus (WebCodecs + Ogg-Container), MP3 (lamejs + LAME-Info-Rahmen),
   ZIP (ohne Kompression), Speichern, Zahlenformat.
   Klassisches Skript ohne Module, damit es per file:// läuft; braucht vendor/lamejs.iife.js für MP3.
   ========================================================= */

/* ---- Sprache der Werkzeuge (DE/EN): Umschalter oben rechts, gespeichert unter baalbarian.tools.lang;
   ohne eigene Wahl Deutsch. Namen in den Tabellen stehen in beiden Sprachen (gewählte oben).
   Statischer Text: <span class="de">…</span><span class="en">…</span> (per CSS ausgeblendet) oder
   data-de/data-en (Text), data-de-ph/data-en-ph (Platzhalter), data-de-title/data-en-title (Tooltip).
   Dynamischer Text: L('deutsch', 'english'); onLang(fn) läuft nach jedem Wechsel. ---- */
const LANG_KEY = 'baalbarian.tools.lang';
let toolLang = (() => {
  const pick = (v) => (v === 'de' || v === 'en' ? v : null);
  try { return pick(JSON.parse(localStorage.getItem(LANG_KEY))) || 'de'; }
  catch (e) { return 'de'; }
})();
const L = (de, en) => (toolLang === 'de' ? de : en);
const langHandlers = [];
const onLang = (fn) => { langHandlers.push(fn); };
function applyLang() {
  document.documentElement.lang = toolLang;
  for (const el of document.querySelectorAll('[data-de]')) el.textContent = el.dataset[toolLang];
  for (const el of document.querySelectorAll('[data-de-ph]')) el.placeholder = el.dataset[toolLang + 'Ph'];
  for (const el of document.querySelectorAll('[data-de-title]')) el.title = el.dataset[toolLang + 'Title'];
  for (const b of document.querySelectorAll('.lang button')) b.classList.toggle('on', b.dataset.lang === toolLang);
}
function setToolLang(l) {
  if (l !== 'de' && l !== 'en') return;
  toolLang = l;
  try { localStorage.setItem(LANG_KEY, JSON.stringify(l)); } catch (e) { /* ignorieren */ }
  applyLang();
  for (const fn of langHandlers) fn();
}
// Umschalter einsetzen (oben rechts) und den Seitentext auf die aktuelle Sprache stellen
function initLang() {
  const css = document.createElement('style');
  // Seite so breit wie die Tabelle: Umschalter und Regler sitzen rechts bündig über der Tabelle, nicht am Fensterrand
  css.textContent = 'body { position: relative; box-sizing: border-box; max-width: 1248px; }'
    + 'html[lang="de"] .en, html[lang="en"] .de { display: none !important; }'
    // Vorschau: Abspielknopf, Pegelanzeige, Lautstärkeregler, laufende Zeile
    + 'button.play { padding: 4px 10px; min-width: 38px; } button.play.on { background: #c0623a; border-color: #e08a5a; color: #fff; }'
    + 'tr.playing td { background: #2c2236; }'
    + '.meter { display: inline-block; width: 60px; height: 6px; background: #2e2638; vertical-align: middle; margin-left: 6px; }'
    + '.meter i { display: block; height: 100%; width: 0; background: #c0623a; }'
    + '.vol { margin-left: auto; display: flex; align-items: center; gap: 8px; font-size: 12px; color: #b8a890; }'
    + '.vol input { width: 160px; accent-color: #c0623a; } .vol output { font-family: monospace; min-width: 44px; }'
    // Smartphone: Zeilen als Karten, Spaltenköpfe als Sortierknöpfe, große Tippflächen
    + '@media (max-width: 720px) {'
    + ' body { padding: 14px 12px 40px; font-size: 15px; }'
    + ' h1 { font-size: 19px; line-height: 1.3; }'
    + ' .lang { position: static !important; width: max-content; margin: 0 0 8px auto; } .lang button { padding: 8px 14px !important; }'
    + ' p { font-size: 13px; }'
    + ' .bar { gap: 8px; margin: 12px 0 14px; }'
    + ' .bar > select { flex: 1 1 100%; min-height: 42px; } .bar > button { flex: 1 1 40%; min-height: 42px; }'
    + ' #status { flex-basis: 100%; } progress { flex: 1 1 100%; width: auto; }'
    + ' input[type="search"] { width: 100%; min-height: 42px; font-size: 16px; }'
    + ' .vol { margin-left: 0; flex-basis: 100%; } .vol input { flex: 1; width: auto; }'
    + ' table, tbody { display: block; width: 100%; }'
    + ' thead { display: block; } thead tr { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 10px; }'
    + ' thead th { display: none; } thead th.sort { display: block !important; border: 1px solid #5a4e60; padding: 6px 10px; font-size: 13px; }'
    + ' tbody tr { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 12px 2px; border-bottom: 1px solid #2e2638; }'
    + ' tbody tr[hidden] { display: none; }'
    + ' tbody td { display: block !important; border: 0; padding: 0; }'
    + ' tbody td.name { flex-basis: 100%; }'
    + ' tbody td:nth-last-child(2) { flex: 1 1 55%; display: flex !important; align-items: center; }'   // ▶ immer in neuer Zeile, Download daneben
    + ' tbody td:last-child button { min-height: 42px; }'
    + ' button.play { min-height: 42px; min-width: 48px; font-size: 16px; }'
    + ' tr.empty td { flex-basis: 100%; }'
    + '}'
    + '.lang { position: absolute; top: 20px; right: 24px; display: flex; border: 1px solid #8a7a6a; }'
    + '.lang button { border: 0; padding: 4px 12px; background: #221b2a; color: #9a8fa0; }'
    + '.lang button.on { background: #5a4e60; color: #f2e4c8; }';
  document.head.appendChild(css);
  const box = document.createElement('div');
  box.className = 'lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Sprache / Language');
  for (const l of ['de', 'en']) {
    const b = document.createElement('button');
    b.textContent = l.toUpperCase(); b.dataset.lang = l;
    b.addEventListener('click', () => setToolLang(l));
    box.appendChild(b);
  }
  document.body.insertBefore(box, document.body.firstChild);   // Handy: eigene Zeile über der Überschrift
  applyLang();
}

/* ---- Vorschau: Wiedergabe über WebAudio (kein <audio>-Element), daher ohne Medientasten, Kopfhörer-
   Pause/Fortsetzen oder Media-Session des Systems. Lautstärke bis 400 % mit Begrenzer, Pegelanzeige.
   Preview.bindVolume(input, output, storageKey, standard); Preview.toggle(id, getBuffer, opts):
   getBuffer(ctx) → AudioBuffer; opts: loop, offset (Start in s), onLoad (rendert noch), onStart(dauer), onStop,
   onLevel(0…1), onTick(position, dauer). Preview.seek(id, s) springt im laufenden Titel.
   Zweiter Klick auf dieselbe id hält an; ein neuer Titel beendet den alten. ---- */
const Preview = (() => {
  let pv = null, cur = null, vol = null;
  function chain() {
    if (pv) return pv;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const gain = ctx.createGain(), lim = ctx.createDynamicsCompressor(), an = ctx.createAnalyser();
    lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1;
    an.fftSize = 512;
    gain.connect(lim); lim.connect(an); an.connect(ctx.destination);
    pv = { ctx, gain, an };
    applyVol();
    return pv;
  }
  function applyVol() {
    if (!vol) return;
    vol.output.textContent = `${vol.input.value} %`;
    try { localStorage.setItem(vol.key, JSON.stringify(+vol.input.value)); } catch (e) { /* ignorieren */ }
    if (pv) pv.gain.gain.setTargetAtTime(vol.input.value / 100, pv.ctx.currentTime, 0.02);
  }
  function bindVolume(input, output, key, def) {
    let v = def;
    try { const s = JSON.parse(localStorage.getItem(key)); if (Number.isFinite(s)) v = s; } catch (e) { /* Standard */ }
    vol = { input, output, key };
    input.value = v;
    input.addEventListener('input', applyVol);
    applyVol();
  }
  function stop() {
    if (!cur) return;
    const me = cur;
    cur = null;
    if (me.src) { me.src.onended = null; try { me.src.stop(); } catch (e) { /* schon zu Ende */ } }
    cancelAnimationFrame(me.raf);
    if (me.opts.onStop) me.opts.onStop();
  }
  // Quelle (neu) starten – auch zum Springen: AudioBufferSourceNode lässt sich nur einmal starten
  function startAt(me, offset) {
    const { ctx, gain } = pv;
    if (me.src) { me.src.onended = null; try { me.src.stop(); } catch (e) { /* schon zu Ende */ } }
    const src = me.src = ctx.createBufferSource();
    src.buffer = me.buf; src.loop = !!me.opts.loop; src.connect(gain);
    src.onended = () => { if (cur === me) stop(); };
    me.offset = Math.max(0, Math.min(offset, me.buf.duration - 0.01)); me.t0 = ctx.currentTime;
    src.start(0, me.offset);
  }
  // Wiedergabeposition in s (Schleifen laufen im Kreis)
  function pos(me) {
    if (!me || !me.src) return 0;
    const t = me.offset + (pv.ctx.currentTime - me.t0), d = me.buf.duration;
    return me.opts.loop ? t % d : Math.min(t, d);
  }
  async function toggle(id, getBuffer, opts = {}) {
    const again = cur && cur.id === id;
    stop();
    if (again) return;                                   // zweiter Klick: anhalten
    const { ctx, an } = chain();
    const me = cur = { id, src: null, buf: null, raf: 0, opts, offset: 0, t0: 0 };
    if (opts.onLoad) opts.onLoad();
    if (ctx.state === 'suspended') await ctx.resume();
    let buf;
    try { buf = await getBuffer(ctx); } catch (err) { if (cur === me) stop(); throw err; }
    if (cur !== me) return;                              // inzwischen angehalten oder anderer Titel
    me.buf = buf;
    if (opts.onStart) opts.onStart(buf.duration);
    const data = new Float32Array(an.fftSize);
    const draw = () => {
      if (opts.onLevel) {
        an.getFloatTimeDomainData(data);
        let p = 0;
        for (const x of data) p = Math.max(p, Math.abs(x));
        opts.onLevel(Math.min(1, p));
      }
      if (opts.onTick) opts.onTick(pos(me), buf.duration);
      me.raf = requestAnimationFrame(draw);
    };
    startAt(me, opts.offset || 0);
    draw();
  }
  // springen (nur im laufenden Titel)
  function seek(id, t) { if (cur && cur.id === id && cur.buf) startAt(cur, t); }
  const decode = (ctx, blob) => blob.arrayBuffer().then((b) => ctx.decodeAudioData(b));
  return { bindVolume, toggle, stop, seek, decode, get playing() { return cur && cur.id; } };
})();

const MB = 1024 * 1024;
const num = (n, d = 1) => n.toLocaleString(toolLang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// 16-Bit-PCM-WAV, mono
function wav(samples, sr) {
  const buf = new ArrayBuffer(44 + samples.length * 2), v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}

/* ---- MP3: Kodierung per lamejs (vendor/lamejs.iife.js), mono, 128 kbit/s ----
   MP3 hat am Anfang ein Encoder-Delay und am Ende Füllrahmen. lamejs schreibt keinen
   LAME-Info-Rahmen, darum setzt das Tool ihn selbst davor: Er nennt Vor- und Nachlauf,
   und Player, die das auswerten (Chrome, Firefox, VLC, foobar2000 …), spielen lückenlos.
   Wie bei OGG bekommt die Schleife Ende/Anfang als Vor-/Nachlauf (Delay-Feld max. 4095). */
const MP3_KBPS = 128, MP3_DELAY = 576, MP3_WRAP = 1152;
const MP3_BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];   // MPEG-1 Layer III
const MP3_SR = { 0: 44100, 1: 48000, 2: 32000 };
// CRC-16 (Polynom 0x8005, gespiegelt = 0xA001, Startwert 0) wie im LAME-Info-Rahmen
const CRC16 = new Uint16Array(256);
for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1; CRC16[i] = c; }
const crc16 = (b, crc = 0) => { for (let i = 0; i < b.length; i++) crc = (crc >>> 8) ^ CRC16[(crc ^ b[i]) & 255]; return crc; };

function mp3(loop, sr, wrap = true) {
  const w = Math.min(MP3_WRAP, loop.length), src = new Float32Array(loop.length + 2 * w);
  src.set(loop, w);
  if (wrap) { src.set(loop.subarray(loop.length - w), 0); src.set(loop.subarray(0, w), w + loop.length); }
  const pcm = new Int16Array(src.length);
  for (let i = 0; i < src.length; i++) {
    const s = Math.max(-1, Math.min(1, src[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const enc = new lamejs.Mp3Encoder(1, sr, MP3_KBPS), parts = [], BLOCK = 1152 * 16;
  for (let i = 0; i < pcm.length; i += BLOCK) {
    const out = enc.encodeBuffer(pcm.subarray(i, i + BLOCK));
    if (out.length) parts.push(new Uint8Array(out));
  }
  const fl = enc.flush();
  if (fl.length) parts.push(new Uint8Array(fl));
  const audio = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { audio.set(p, o); o += p.length; }

  // Rahmen zählen (MPEG-1 Layer III: Größe = 144 · Bitrate / Abtastrate + Padding)
  let frames = 0;
  for (let i = 0; i + 4 <= audio.length; frames++) {
    if (audio[i] !== 0xff || (audio[i + 1] & 0xe0) !== 0xe0) throw new Error('MP3: Rahmen nicht gefunden');
    i += Math.floor(144000 * MP3_BR[audio[i + 2] >> 4] / MP3_SR[(audio[i + 2] >> 2) & 3]) + ((audio[i + 2] >> 1) & 1);
  }
  const delay = MP3_DELAY + w, pad = frames * 1152 - delay - loop.length;
  if (pad < 0 || pad > 4095 || delay > 4095) throw new Error(`MP3: Vor-/Nachlauf passt nicht (${delay}/${pad})`);

  // LAME-Info-Rahmen: stiller Rahmen gleicher Bauart, statt Klangdaten der Info-Kopf
  const size = Math.floor(144000 * MP3_KBPS / sr), tag = new Uint8Array(size), v = new DataView(tag.buffer);
  tag.set(audio.subarray(0, 4), 0); tag[2] &= ~0x02;              // Kopf des ersten Rahmens, ohne Padding
  let t = 4 + ((tag[3] >> 6) === 3 ? 17 : 32);                  // nach der Seiteninfo (mono 17, stereo 32 Byte)
  tag.set([0x49, 0x6e, 0x66, 0x6f], t);                          // "Info" (CBR)
  v.setUint32(t + 4, 0x0f);                                     // Rahmen, Bytes, TOC, Qualität vorhanden
  v.setUint32(t + 8, frames); v.setUint32(t + 12, size + audio.length);
  for (let i = 0; i < 100; i++) tag[t + 16 + i] = Math.floor(i * 256 / 100);   // TOC: bei CBR linear
  v.setUint32(t + 116, 50);
  t += 120;
  tag.set(new TextEncoder().encode('LAME3.100'), t);
  tag[t + 9] = 0x01;                                             // Revision 0, Methode CBR
  tag[t + 20] = Math.min(255, MP3_KBPS);
  tag[t + 21] = delay >> 4; tag[t + 22] = ((delay & 15) << 4) | (pad >> 8); tag[t + 23] = pad & 255;
  v.setUint32(t + 28, size + audio.length);
  v.setUint16(t + 32, crc16(audio));
  v.setUint16(t + 34, crc16(tag.subarray(0, t + 34)));
  return new Blob([tag, audio], { type: 'audio/mpeg' });
}

/* ---- OGG/Opus: Kodierung per WebCodecs (AudioEncoder), Ogg-Container von Hand ----
   Ohne Fremdcode, läuft auch per file://. Opus arbeitet intern immer mit 48 kHz,
   darum rendert das Tool für OGG gleich in 48 kHz. */
const OPUS = { codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 96000 };
async function opusSupported() {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return false;
  try { return !!(await AudioEncoder.isConfigSupported(OPUS)).supported; } catch (e) { return false; }
}

/* Nahtlose Schleife: Der Encoder bekommt das Schleifenende als Vorlauf und den Anfang als Nachlauf,
   damit er an der Naht „eingeschwungen“ ist. Beides schneiden pre-skip bzw. die letzte Granulposition
   beim Abspielen wieder weg – die Datei ist danach sample-genau so lang wie die Schleife. */
const WRAP = 9600;   // 200 ms
// wrap = false (Fassung „Zum Anhören“): Vor- und Nachlauf bleiben still
async function encodeOpus(loop, wrap = true) {
  const w = Math.min(WRAP, loop.length), samples = new Float32Array(loop.length + 2 * w);
  samples.set(loop, w);
  if (wrap) { samples.set(loop.subarray(loop.length - w), 0); samples.set(loop.subarray(0, w), w + loop.length); }
  const packets = [];
  let head = null, fail = null;
  const enc = new AudioEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      // Dauer in µs → Samples bei 48 kHz (Opus-Standardrahmen: 20 ms = 960)
      packets.push({ data, n: chunk.duration ? Math.round(chunk.duration * 0.048) : 960 });
      const d = meta && meta.decoderConfig && meta.decoderConfig.description;
      if (d && !head) head = d instanceof ArrayBuffer ? new Uint8Array(d.slice(0)) : new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
    },
    error: (e) => { fail = e; },
  });
  enc.configure(OPUS);
  const sr = OPUS.sampleRate;
  for (let i = 0; i < samples.length; i += sr) {
    const part = samples.slice(i, Math.min(samples.length, i + sr));
    const ad = new AudioData({ format: 'f32', sampleRate: sr, numberOfChannels: 1, numberOfFrames: part.length, timestamp: Math.round(i / sr * 1e6), data: part });
    enc.encode(ad); ad.close();
  }
  await enc.flush(); enc.close();
  if (fail) throw fail;
  // Vorlauf des Encoders (pre-skip) aus dem mitgelieferten OpusHead, sonst libopus-Standard (312)
  const isHead = head && head.length >= 19 && String.fromCharCode(...head.subarray(0, 8)) === 'OpusHead';
  return { packets, preSkip: (isHead ? head[10] | (head[11] << 8) : 312) + w };
}

// Ogg-Prüfsumme: CRC-32, Polynom 0x04C11DB7, nicht gespiegelt, Startwert 0
const CRC = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let r = i << 24;
  for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
  CRC[i] = r >>> 0;
}
function oggPage(packets, granule, seq, flags, serial) {
  const lace = [];
  for (const p of packets) { let n = p.length; while (n >= 255) { lace.push(255); n -= 255; } lace.push(n); }
  const body = packets.reduce((s, p) => s + p.length, 0);
  const page = new Uint8Array(27 + lace.length + body), v = new DataView(page.buffer);
  page.set([0x4f, 0x67, 0x67, 0x53], 0);                       // "OggS", Version 0
  page[5] = flags;                                               // 2 = erste Seite, 4 = letzte Seite
  v.setUint32(6, granule % 0x100000000, true); v.setUint32(10, Math.floor(granule / 0x100000000), true);
  v.setUint32(14, serial, true); v.setUint32(18, seq, true);
  page[26] = lace.length; page.set(lace, 27);
  let o = 27 + lace.length;
  for (const p of packets) { page.set(p, o); o += p.length; }
  let c = 0;
  for (let i = 0; i < page.length; i++) c = ((c << 8) ^ CRC[((c >>> 24) ^ page[i]) & 255]) >>> 0;
  v.setUint32(22, c, true);
  return page;
}
function oggOpus({ packets, preSkip }, total, title) {
  const te = new TextEncoder();
  const head = new Uint8Array(19), hv = new DataView(head.buffer);
  head.set(te.encode('OpusHead'), 0);
  head[8] = 1; head[9] = 1;                                      // Version 1, mono
  hv.setUint16(10, preSkip, true); hv.setUint32(12, OPUS.sampleRate, true);  // Verstärkung 0, Mapping 0
  const vendor = te.encode('Baalbarian music export');
  const comments = [`TITLE=${title}`, 'ALBUM=Baalbarian'].map((c) => te.encode(c));
  const tags = new Uint8Array(16 + vendor.length + comments.reduce((s, c) => s + 4 + c.length, 0)), tv = new DataView(tags.buffer);
  tags.set(te.encode('OpusTags'), 0); tv.setUint32(8, vendor.length, true); tags.set(vendor, 12);
  let o = 12 + vendor.length;
  tv.setUint32(o, comments.length, true); o += 4;
  for (const c of comments) { tv.setUint32(o, c.length, true); tags.set(c, o + 4); o += 4 + c.length; }

  const serial = (Math.random() * 0x100000000) >>> 0, pages = [];
  let seq = 0, cum = 0, group = [], laces = 0;
  pages.push(oggPage([head], 0, seq++, 2, serial));
  pages.push(oggPage([tags], 0, seq++, 0, serial));
  // Granulposition der letzten Seite = Vorlauf + echte Länge: Player schneiden Nachlauf und Auffüllen ab –
  // aber nur innerhalb der letzten Seite. Darum beginnt sie mit dem Paket, in dem die Schleife endet.
  const end = preSkip + total;
  const flush = (last) => {
    pages.push(oggPage(group, last ? Math.min(cum, end) : cum, seq++, last ? 4 : 0, serial));
    group = []; laces = 0;
  };
  let tail = false;
  for (const p of packets) {
    const l = Math.floor(p.data.length / 255) + 1;
    if (!tail && cum + p.n >= end) { tail = true; if (group.length) flush(false); }
    if (group.length && (laces + l > 255 || (!tail && group.length >= 50))) flush(false);
    group.push(p.data); laces += l; cum += p.n;
  }
  flush(true);
  return new Blob(pages, { type: 'audio/ogg' });
}

/* ---- ZIP (ohne Kompression: OGG/MP3 sind schon komprimiert) ---- */
const CRC32 = new Uint32Array(256);
for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC32[i] = c >>> 0; }
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC32[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
async function zip(files) {
  const te = new TextEncoder(), d = new Date(), parts = [], central = [];
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let offset = 0;
  for (const f of files) {
    const data = new Uint8Array(await f.blob.arrayBuffer()), name = te.encode(f.name), crc = crc32(data);
    const h = new Uint8Array(30 + name.length), hv = new DataView(h.buffer);       // lokaler Kopf
    hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true); hv.setUint16(6, 0x0800, true);   // UTF-8-Namen
    hv.setUint16(10, time, true); hv.setUint16(12, date, true); hv.setUint32(14, crc, true);
    hv.setUint32(18, data.length, true); hv.setUint32(22, data.length, true); hv.setUint16(26, name.length, true);
    h.set(name, 30);
    const c = new Uint8Array(46 + name.length), cv = new DataView(c.buffer);       // Eintrag im Verzeichnis
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint16(12, time, true); cv.setUint16(14, date, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true); c.set(name, 46);
    parts.push(h, data); central.push(c); offset += h.length + data.length;
    await wait(0);
  }
  const size = central.reduce((s, c) => s + c.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, size, true); ev.setUint32(16, offset, true);
  return new Blob([...parts, ...central, e], { type: 'application/zip' });
}

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
