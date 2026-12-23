'use strict';

/* =========================================================
   Neue Spielversion erkennen und laden (Banner im Titel, Zeile im Pausemenü)
   GitHub Pages liefert alles mit max-age=600 und ohne Versionszusatz: Wer den Tab offen lässt oder
   Skripte aus dem Cache bekommt, spielt sonst unbemerkt eine alte Version.
   poll() liest GAME_VERSION aus der js/config.js auf dem Server, die einzige Quelle bleibt also dort.
   Per file:// gibt es keinen Server, dort wird nie geprüft.
   ========================================================= */

const UPDATE_EVERY = 10 * 60 * 1000;   // Abstand der Prüfungen (ms), passend zu max-age von GitHub Pages
const UPDATE_TIMEOUT = 20 * 1000;      // so lange darf das Laden je Abschnitt dauern (Skripte, Bilder)

// a neuer als b? Zahl für Zahl, denn 0.10.10 > 0.10.9
function versionNewer(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0;
  }
  return false;
}

const Updater = {
  latest: null,       // neuere Version auf dem Server, sonst null
  loading: false,     // neue Version wird geholt: das Titelmenü nimmt so lange nichts an
  nextAt: 0,

  // aus dem Titel und der Pause in jedem Schritt gerufen, fragt höchstens alle UPDATE_EVERY nach
  poll() {
    if (location.protocol === 'file:' || this.loading || performance.now() < this.nextAt) return;
    this.nextAt = performance.now() + UPDATE_EVERY;
    this.check().catch(() => {});   // offline: still, beim nächsten Mal wieder
  },

  async check() {
    // no-store: sonst läge danach die neue config.js neben alten Skripten im Cache
    const r = await fetch('js/config.js', { cache: 'no-store' });
    if (!r.ok) return;
    const m = /const GAME_VERSION = '(\d+(?:\.\d+)*)'/.exec(await r.text());
    if (m) this.latest = versionNewer(m[1], GAME_VERSION) ? m[1] : null;
  },

  // Cache auffrischen, dann neu laden. location.reload() allein nähme Skripte bis zu 10 Minuten lang
  // weiter aus dem Cache und könnte alte und neue mischen. Schlägt es fehl, läuft das Spiel einfach weiter.
  async load() {
    if (this.loading) return;
    this.loading = true;
    g.toast = null;       // Fehlermeldung eines früheren Versuchs
    try {
      await this.stage(async (get) => {
        const html = await (await get(location.pathname)).text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const files = [...doc.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'));
        if (!files.length) throw new Error('keine Skripte in der Seite');
        await Promise.all(files.map((f) => get(f).then((r) => r.arrayBuffer())));
      });
      // Bilder: ein fehlender oder umbenannter Bogen hält das Neuladen nicht auf
      const sheets = typeof SPRITE_MANIFEST === 'undefined' ? []
        : Object.values(SPRITE_MANIFEST).flatMap((s) => [s.sheet, ...Object.values(s.variants || {})]);
      await this.stage((get) => Promise.allSettled(sheets.map((f) => get('assets/sprites/' + f).then((r) => r.arrayBuffer()))));
      location.reload();
    } catch (e) {
      console.warn('[update] ' + e.message);
      this.loading = false;
      Sfx.denied();
      g.toast = { text: tr('update.failed'), t: 3 };
    }
  },

  // Abschnitt mit gemeinsamer Zeitgrenze; no-cache fragt nach, Unverändertes kostet nur eine 304-Antwort
  async stage(fn) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), UPDATE_TIMEOUT);
    try {
      return await fn(async (url) => {
        const r = await fetch(url, { cache: 'no-cache', signal: stop.signal });
        if (!r.ok) throw new Error(url + ': ' + r.status);
        return r;
      });
    } finally { clearTimeout(timer); }
  },
};
