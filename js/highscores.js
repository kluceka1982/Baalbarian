'use strict';

/* =========================================================
   Bestenliste („Ruhmeshalle“): Top 10 mit Namen,
   gespeichert im localStorage, Export/Import als JSON.
   Ein leerer Name wird beim Zeichnen als tr('scores.anon')
   angezeigt, damit er sprachabhängig bleibt.
   Zwei Tafeln: Blutarena (Scores selbst) und Endloser Abstieg
   (Scores.endless, eigener Schlüssel, Einträge mit Kreis, Flüchen
   und Zehnten). Scores.of(mode) liefert die Tafel eines Modus.
   ========================================================= */

const Scores = (function () {
  const KEY = 'baalbarian.scores';
  const MAX = 10;
  const NAME_MAX = 12;
  const NAME_CHAR = /[\p{L}\p{N} ._'\-]/u;

  function sanitizeName(str) {
    if (typeof str !== 'string') return '';
    let out = '';
    for (const ch of str) {
      if (NAME_CHAR.test(ch)) out += ch;
      if ([...out].length >= NAME_MAX) break;
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : null);
  const isoOrNull = (v) => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
  // Pfad des letzten Durchgangs (ab v0.7.9): bis zu drei verschiedene mittlere Reiche; fehlt bei älteren Einträgen → []
  const cleanPath = (v) => (Array.isArray(v) ? [...new Set(v.filter((id) => MID_REALMS.includes(id)))].slice(0, 3) : []);

  // Eintrag prüfen und in eine saubere Form bringen; ungültig → null
  function cleanArena(e) {
    if (!e || typeof e !== 'object') return null;
    const score = num(e.score);
    if (score === null) return null;
    const wave = num(e.wave), kills = num(e.kills), combo = num(e.combo);
    return {
      name: sanitizeName(e.name),
      score: Math.round(score),
      wave: wave === null ? null : Math.round(wave),
      kills: kills === null ? null : Math.round(kills),
      combo: combo === null ? null : Math.round(combo * 10) / 10,
      hero: isHeroId(e.hero) ? e.hero : null,   // gewählter Barbar; fehlt bei alten Einträgen
      date: isoOrNull(e.date),
      // ab v0.5.1 (alle optional): Kennung des Laufs, Zahl der vollendeten Durchläufe (Abspann 0–3), gewähltes wahres Ende
      runId: typeof e.runId === 'string' && /^[a-z0-9]{4,24}$/i.test(e.runId) ? e.runId : null,
      clears: Number.isFinite(e.clears) ? clamp(Math.round(e.clears), 0, NG_MAX + 1) : 0,
      ending: e.ending === 'throne' || e.ending === 'shatter' ? e.ending : null,
      path: cleanPath(e.path),
      // ab v0.8.0: eingefrorener Meistergrad des Laufs und Ruhmessterne des Barbaren (js/mastery.js)
      lv: Number.isFinite(e.lv) ? clamp(Math.round(e.lv), 1, MASTERY.maxRank) : null,
      stars: Number.isFinite(e.stars) && e.stars > 0 ? Math.round(e.stars) : 0,
      // ab v0.8.14: Beiname (id einer Ruhmestat, js/deeds.js); geprüft wird erst beim Zeichnen
      title: typeof e.title === 'string' && /^[a-z0-9]{2,24}$/i.test(e.title) ? e.title : null,
    };
  }
  // Endloser Abstieg (ab v0.9.0): ohne Abspann und Ende, dafür tiefster Kreis, getragene Flüche (Stufen) und gezahlte Zehnte;
  // wave = durchgehende Welle, path = Pfad des tiefsten Kreises
  function cleanEndless(e) {
    const a = cleanArena(e);
    if (!a) return null;
    delete a.clears; delete a.ending;
    const int = (v, lo, hi, def) => (Number.isFinite(v) ? clamp(Math.round(v), lo, hi) : def);
    a.circle = int(e.circle, 1, 999, 1);
    a.curses = int(e.curses, 0, 99, 0);
    a.tithes = int(e.tithes, 0, 99, 0);
    return a;
  }

  // Punkte absteigend; bei Gleichstand gewinnt der ältere Eintrag
  function compare(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    const da = a.date ? Date.parse(a.date) : -Infinity;
    const db = b.date ? Date.parse(b.date) : -Infinity;
    return da - db;
  }

  const sameEntry = (a, b) => a.name === b.name && a.score === b.score && a.date === b.date;

  /* Tafel: Liste unter key, bereinigt mit clean; endless = Einträge mit Kreis statt Abspann (Zusammenführen je Lauf) */
  function makeBoard(key, clean, endless) {
    const stored = Store.get(key, []);
    let list = (Array.isArray(stored) ? stored : []).map(clean).filter(Boolean).sort(compare).slice(0, MAX);

    // Migration: alter Einzel-Rekord ohne Namen soll nicht verschwinden
    if (!list.length && !endless) {
      const old = Store.get('baalbarian.highscore', 0);
      if (typeof old === 'number' && old > 0) {
        list = [{ name: '', score: Math.round(old), wave: null, kills: null, combo: null, date: null }];
        Store.set(key, list);
      }
    }

    const save = () => Store.set(key, list);
    // derselbe Lauf, späterer Stand: Werte, die nur mit den Punkten zusammen gelten
    const takeRun = (old, e) => {
      old.score = e.score; old.wave = e.wave; old.kills = e.kills; old.date = e.date;
      if (endless) { old.circle = e.circle; old.curses = e.curses; old.tithes = e.tithes; }
    };

    function qualifies(score) {
      return score > 0 && (list.length < MAX || score > list[list.length - 1].score);
    }

    // 0-basierter Platz, den diese Punktzahl jetzt erreichen würde (neuer Eintrag zählt als jüngster)
    function rankFor(score) {
      let i = 0;
      while (i < list.length && list[i].score >= score) i++;
      return i;
    }

    function add(entry) {
      const e = clean(entry);
      if (!e) return -1;
      list.push(e);
      list.sort(compare);
      list = list.slice(0, MAX);
      save();
      return list.indexOf(e);
    }

    // Eintrag desselben Laufs (New Game+) oder null
    const findRun = (runId) => (runId ? list.find((x) => x.runId === runId) || null : null);

    // Lauf eintragen oder seinen Eintrag aktualisieren: höhere Punktzahl, Stufe und Ende werden übernommen.
    // Gibt den Platz (0-basiert) zurück, -1 wenn der Lauf nicht (mehr) in der Liste steht.
    function upsert(entry) {
      const e = clean(entry);
      if (!e) return -1;
      const old = findRun(e.runId);
      if (!old) return add(e);
      if (e.score > old.score) takeRun(old, e);
      old.combo = Math.max(old.combo || 0, e.combo || 0);
      if (!endless) { old.clears = Math.max(old.clears, e.clears); old.ending = e.ending || old.ending; }
      if (e.path.length) old.path = e.path;   // Pfad des letzten Durchgangs; ein Tod in den Ruinen einer NG+-Stufe löscht ihn nicht
      if (e.lv) old.lv = e.lv;
      old.stars = Math.max(old.stars || 0, e.stars || 0);
      old.title = e.title;   // der Beiname, mit dem der Lauf zuletzt eingetragen wurde
      if (e.name) old.name = e.name;
      list.sort(compare);
      save();
      return list.indexOf(old);
    }

    // Einträge aus einem Export übernehmen; gibt die Zahl neu aufgenommener Einträge zurück
    function mergeFrom(raw) {
      if (!Array.isArray(raw)) throw new Error('invalid');
      const incoming = raw.map(clean).filter(Boolean);
      const fresh = [];
      for (const e of incoming) {
        const pool = list.concat(fresh);
        // derselbe Lauf aus einem älteren/neueren Export: zusammenführen wie upsert, nicht doppelt eintragen
        const same = e.runId ? pool.find((x) => x.runId === e.runId) : null;
        if (same) {
          // der Pfad folgt dem Stand mit mehr Punkten (also dem späteren); fehlt er dort, bleibt der andere
          if (e.score > same.score) { takeRun(same, e); if (e.path.length) same.path = e.path; }
          if (!same.path.length) same.path = e.path;
          same.combo = Math.max(same.combo || 0, e.combo || 0);
          if (!endless) { same.clears = Math.max(same.clears, e.clears); same.ending = same.ending || e.ending; }
          same.title = same.title || e.title;
          continue;
        }
        if (!pool.some((x) => sameEntry(x, e))) fresh.push(e);
      }
      const merged = list.concat(fresh).sort(compare).slice(0, MAX);
      const added = fresh.filter((e) => merged.includes(e)).length;
      list = merged;
      save();
      return added;
    }

    // Tafel leeren (Optionen → Fortschritt zurücksetzen, js/menu.js)
    function clear() {
      list = [];
      save();
    }

    return {
      get list() { return list; },
      best() { return list.length ? list[0].score : 0; },
      bestWave() { return list.reduce((m, e) => Math.max(m, e.wave || 0), 0); },
      qualifies, rankFor, add, upsert, findRun, mergeFrom, clear,
    };
  }

  const arena = makeBoard('baalbarian.scores', cleanArena, false);
  const endless = makeBoard('baalbarian.scores.endless', cleanEndless, true);

  function exportFile() {
    const now = new Date();
    // version = Dateiformat (2: mit Statistik, 3: Einträge mit Pfad, 4: mit Meisterschaft, 5: mit Ruhmestaten,
    // 6: mit der Tafel des Endlosen Abstiegs), nicht die Spielversion
    Stats.flush();
    const data = { game: 'Baalbarian', version: 6, gameVersion: GAME_VERSION, exported: now.toISOString(), scores: arena.list, endless: endless.list, stats: Stats.data, mastery: Mastery.exportData(), deeds: Deeds.exportData() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const pad = (n) => String(n).padStart(2, '0');
    const a = document.createElement('a');
    a.href = url;
    a.download = `baalbarian-highscores-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Öffnet den Dateidialog; done(n, stats) mit Anzahl neuer Einträge und ob eine Statistik übernommen wurde, done(-1) bei Fehler
  function importFile(done) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let n, stats = false, mastery = false, deeds = false;
        try {
          const data = JSON.parse(reader.result);
          // ältere Dateien (bis Format 5, auch eine bloße Liste) kennen nur die Blutarena
          n = arena.mergeFrom(Array.isArray(data) ? data : data && data.scores);
          if (data && Array.isArray(data.endless)) n += endless.mergeFrom(data.endless);
          stats = Stats.merge(data && data.stats);   // ab Dateiformat 2; ältere Dateien haben keine
          mastery = Mastery.merge(data && data.mastery);   // ab Dateiformat 4: je Barbar das Maximum der EP
          deeds = Deeds.merge(data && data.deeds);         // ab Dateiformat 5: je Tat das frühere Datum, danach die Zähler-Taten
        } catch (err) { n = -1; }
        done(n, stats, mastery, deeds);
      };
      reader.onerror = () => done(-1);
      reader.readAsText(file);
    });
    input.addEventListener('cancel', () => input.remove());
    document.body.appendChild(input);
    input.click();
  }

  // Scores selbst ist die Tafel der Blutarena; clear() leert beide (Fortschritt zurücksetzen)
  return {
    MAX, NAME_MAX,
    get list() { return arena.list; },
    best: arena.best, bestWave: arena.bestWave,
    qualifies: arena.qualifies, rankFor: arena.rankFor, add: arena.add, upsert: arena.upsert, findRun: arena.findRun,
    endless,
    of: (mode) => (mode === 'endless' ? endless : arena),
    isNameChar: (ch) => NAME_CHAR.test(ch),
    sanitizeName, exportFile, importFile,
    clear() { arena.clear(); endless.clear(); },
  };
})();
