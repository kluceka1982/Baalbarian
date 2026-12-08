'use strict';

/* =========================================================
   Eingabe: Tastenzustand + "in diesem Schritt gedrückt"
   e.code ist layoutunabhängig (QWERTZ/QWERTY/AZERTY-Position).
   Maustasten laufen als Pseudo-Codes durch dieselben Sets:
   Mouse0 links, Mouse1 Mitte, Mouse2 rechts, Mouse3/Mouse4 Daumen,
   WheelUp/WheelDown (nur "gedrückt", nie gehalten).
   Controller-Tasten kommen als Pad…-Codes aus js/gamepad.js dazu.
   ========================================================= */

const Input = {
  down: new Set(),
  pressed: new Set(),
  onBlur: null,
  onAnyKey: null,
  typing: false,        // Texteingabe (Name für die Ruhmeshalle)
  typed: [],            // getippte Zeichen dieses Schritts; '\b' = Löschen
  capture: null,        // Neubelegung: nächster Code geht nur hierhin – fn(code, key)
  captureMouse: false,  // … und Maustasten zählen dabei (Belegungsseite „Tastatur + Maus“)
  device: 'keys',       // zuletzt benutztes Gerät: 'keys' (Tastatur/Maus) | 'pad' – bestimmt Beschriftungen
  // Mauszeiger in UI-Einheiten (960×540); moved = in diesem Schritt bewegt (nur dann wählt Hover aus)
  mouse: { x: -1, y: -1, moved: false, inside: false },

  isDown(codes) { return codes.some((c) => this.down.has(c)); },
  wasPressed(codes) { return codes.some((c) => this.pressed.has(c)); },
  endStep() { this.pressed.clear(); this.typed.length = 0; this.mouse.moved = false; },
  reset() { this.down.clear(); this.pressed.clear(); this.typed.length = 0; },
  // gemeinsamer Weg für Taste, Maus und Controller: Neubelegung fängt den Code ab
  press(code, key) {
    if (this.capture) {
      const fn = this.capture;
      this.capture = null;
      fn(code, key);
      return;
    }
    this.pressed.add(code);
    this.down.add(code);
  },
};

const isMouseCode = (c) => /^(Mouse\d|Wheel)/.test(c);
const isPadCode = (c) => c.startsWith('Pad');
const PAD_PAGE = 'gamepad';            // Modus und Belegungsseite des Controllers
const BIND_PAGES = CONTROL_MODES;      // Seiten im Belegungsmenü = Modi

/* ---------- Steuerungsmodus & Tastenbelegung ---------- */
const Controls = {
  mode: 'keyboard',     // 'keyboard' = nur Tastatur, 'mouse' = Tastatur + Maus, 'gamepad' = Controller
  binds: null,          // { keyboard: { aktion: [code|null, code|null] }, mouse: {...}, gamepad: {...} } – gamepad gilt immer zusätzlich
  labels: {},           // beim Zuweisen gemerkte Beschriftung je Code (e.key → richtige Taste auf QWERTZ/AZERTY)

  load() {
    const m = Store.get('baalbarian.controlMode', 'keyboard');
    this.mode = CONTROL_MODES.includes(m) ? m : 'keyboard';
    const saved = Store.get('baalbarian.bindings', null);
    this.binds = {};
    for (const mode of BIND_PAGES) {
      const set = this.binds[mode] = {};
      const missing = [];
      // Überbleibsel des verworfenen Branchs „blutsaga“: Er hatte eine eigene Aktion „jump“ und dafür
      // Leertaste (Wirbel) bzw. A (Controller-Sprung) umgezogen. Wem diese Codes fehlen, bekommt den Standard zurück.
      const legacy = saved && saved[mode] && Array.isArray(saved[mode].jump) ? saved[mode].jump.filter(Boolean) : [];
      for (const a of ACTIONS) {
        const s = saved && saved[mode] && saved[mode][a];
        const ok = Array.isArray(s) && s.length === 2 && s.every((c) => c === null || typeof c === 'string');
        const lost = ok && legacy.some((c) => DEFAULT_BINDINGS[mode][a].includes(c) && !s.includes(c));
        if (ok && !lost) set[a] = s.slice();
        else missing.push(a);
      }
      // Aktionen, die in einer älteren Belegung fehlen, erhalten den Standard –
      // ohne Codes, die dort schon eine andere Aktion trägt (z. B. E als Tritt)
      const used = new Set(Object.values(set).flat().filter(Boolean));
      for (const a of missing) {
        set[a] = DEFAULT_BINDINGS[mode][a].map((c) => (c && used.has(c) ? null : c));
        set[a].forEach((c) => c && used.add(c));
      }
    }
    const lb = Store.get('baalbarian.keylabels', {});
    this.labels = lb && typeof lb === 'object' ? lb : {};
  },
  save() {
    Store.set('baalbarian.bindings', this.binds);
    Store.set('baalbarian.keylabels', this.labels);
  },

  // aktive Codes einer Aktion: Tastatur (nur im Modus Tastatur + Maus auch Maus) plus Controller;
  // im Modus Controller gilt die Tastaturbelegung von „Nur Tastatur“
  keyCodes(action) {
    const set = this.binds[this.mode === PAD_PAGE ? 'keyboard' : this.mode];
    return set[action].filter((c) => c && !isPadCode(c) && (this.mode === 'mouse' || !isMouseCode(c)));
  },
  // Controller-Tasten anzeigen: im Modus Controller immer, sonst wenn zuletzt das Pad benutzt wurde
  padView() { return this.mode === PAD_PAGE || Input.device === 'pad'; },
  padCodes(action) { return this.binds[PAD_PAGE][action].filter((c) => c && isPadCode(c)); },
  codes(action) { return [...this.keyCodes(action), ...this.padCodes(action)]; },
  // Codes für Beschriftungen: nur die des zuletzt benutzten Geräts; ohne Belegung die feste Taste
  // aus KEYS gleichen Namens (pause → ESC bzw. Start)
  labelCodes(action) {
    const pad = this.padView();
    const own = pad ? this.padCodes(action) : this.keyCodes(action);
    if (own.length || !KEYS[action]) return own;
    return KEYS[action].filter((c) => isPadCode(c) === pad).slice(0, 1);
  },
  down(action) { return Input.isDown(this.codes(action)); },
  pressed(action) { return Input.wasPressed(this.codes(action)); },
  // irgendeine der Aktionen gedrückt bzw. gehalten
  anyDown(actions) { return actions.some((a) => this.down(a)); },
  anyPressed(actions) { return actions.some((a) => this.pressed(a)); },
  // wie pressed, aber ohne Maustasten: in Auswahl-Menüs zählt ein Klick nur auf einer Trefferfläche
  pressedKey(action) { return Input.wasPressed(this.codes(action).filter((c) => !isMouseCode(c))); },
  // nur Tastatur: Menünavigation über die Bewegungstasten (das Pad navigiert fest über KEYS.menu*,
  // sonst würde z. B. A als Sprung im Menü nach oben springen)
  pressedKeyboard(action) { return Input.wasPressed(this.keyCodes(action).filter((c) => !isMouseCode(c))); },
  isBound(code) { return ACTIONS.some((a) => this.codes(a).includes(code)); },
  allCodes() { return ACTIONS.flatMap((a) => this.codes(a)); },

  setMode(m) {
    this.mode = m;
    Store.set('baalbarian.controlMode', m);
    Input.reset();
  },
  toggleMode(dir = 1) {
    const n = CONTROL_MODES.length;
    this.setMode(CONTROL_MODES[(CONTROL_MODES.indexOf(this.mode) + dir + n) % n]);
  },
  // Standardbelegung einer Seite (keyboard / mouse / gamepad) wiederherstellen
  resetPage(page = this.mode) {
    for (const a of ACTIONS) this.binds[page][a] = DEFAULT_BINDINGS[page][a].slice();
    this.save();
  },

  // Code zuweisen (null = Platz leeren). Rückgabe: null oder i18n-Schlüssel des Fehlers.
  // movedFrom: Aktion, der der Code dabei weggenommen wurde (sonst null)
  movedFrom: null,
  // page: Seite des Belegungsmenüs (Standard: aktueller Tastaturmodus)
  assign(action, slot, code, key, page = this.mode) {
    const set = this.binds[page];
    this.movedFrom = null;
    if (code !== null) {
      if (RESERVED_CODES.includes(code)) return 'toast.bindReserved';
      if (page === PAD_PAGE && !isPadCode(code)) return 'toast.bindPadOnly';
      if (page !== PAD_PAGE && isPadCode(code)) return 'toast.bindNoPad';
      if (isMouseCode(code) && page !== 'mouse') return 'toast.bindNoMouse';
      if (code.startsWith('Wheel') && HOLD_ACTIONS.includes(action)) return 'toast.bindWheelHold';
      // Konflikt: Code wandert hierher, der alte Platz wird frei
      for (const a of ACTIONS) {
        for (let i = 0; i < 2; i++) {
          if (set[a][i] !== code) continue;
          set[a][i] = null;
          if (a !== action) this.movedFrom = a;
        }
      }
      // ß bleibt ß (toUpperCase machte „SS“); Tottasten (´ ^ auf QWERTZ) melden nur „Dead“
      const DEAD = { Equal: '´', BracketRight: '´', BracketLeft: '^', Quote: '´' };
      if (key && key.length === 1 && key !== ' ') this.labels[code] = key === 'ß' ? 'ß' : key.toUpperCase();
      else if (key === 'Dead' && DEAD[code]) this.labels[code] = DEAD[code];
    }
    set[action][slot] = code;
    this.save();
    return null;
  },

  // Beschriftung einer Taste (über tr, also sprachabhängig)
  label(code) {
    if (!code) return tr('key.none');
    if (isPadCode(code)) {
      const n = code.slice(3);
      // Steuerkreuz und Stick sehen überall gleich aus, Tasten je nach Hersteller
      if (/^(Ls)?(Up|Down|Left|Right)$/.test(n)) return tr('pad.' + n);
      return tr('pad.' + (typeof Pad !== 'undefined' ? Pad.kind : 'xbox') + '.' + n);
    }
    const ARROWS = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
    if (ARROWS[code]) return ARROWS[code];
    const m = /^Mouse(\d)$/.exec(code);
    if (m) return tr('key.mouse' + m[1]);
    const NAMED = {
      Space: 'key.space', ShiftLeft: 'key.shift', ShiftRight: 'key.shift',
      ControlLeft: 'key.ctrl', ControlRight: 'key.ctrl', AltLeft: 'key.alt', AltRight: 'key.alt',
      Escape: 'key.esc', Enter: 'key.enter', NumpadEnter: 'key.enter',
      Tab: 'key.tab', CapsLock: 'key.caps', Backspace: 'key.backspace', Delete: 'key.delete',
      WheelUp: 'key.wheelUp', WheelDown: 'key.wheelDown', Backquote: 'key.backquote',
      PageUp: 'key.pageUp', PageDown: 'key.pageDown', Home: 'key.home', End: 'key.end', Insert: 'key.insert',
      ContextMenu: 'key.menu',
    };
    if (NAMED[code]) return tr(NAMED[code]);
    if (this.labels[code]) return this.labels[code];
    let k;
    if ((k = /^Key([A-Z])$/.exec(code))) return k[1];
    if ((k = /^Digit(\d)$/.exec(code))) return k[1];
    if ((k = /^Numpad(.+)$/.exec(code))) {
      const SYM = { Add: '+', Subtract: '−', Multiply: '×', Divide: '/', Decimal: Lang.locale === 'de-DE' ? ',' : '.' };
      return tr('key.numpad', { k: SYM[k[1]] || k[1] });
    }
    // Satzzeichen ohne gemerkte Beschriftung: Zeichen der US-Belegung statt des Code-Namens
    const PUNCT = { Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<' };
    if (PUNCT[code]) return PUNCT[code];
    return code;
  },
  // Beschriftungen einer Aktion (doppelte wie Umschalt links/rechts nur einmal)
  actionLabels(action) {
    return [...new Set(this.labelCodes(action).map((c) => this.label(c)))];
  },
  actionLabel(action) {
    return this.actionLabels(action)[0] || tr('key.none');
  },
  // feste Taste aus KEYS passend zum Gerät (z. B. start → ENTER bzw. A / ✕)
  keyLabel(id) {
    const pad = this.padView();
    return this.label(KEYS[id].find((c) => isPadCode(c) === pad) || KEYS[id][0]);
  },
};

(function () {
  Controls.load();

  // Developer-Modus (js/dev.js): seine Schnelltasten lösen keine Browser-Funktion aus (F3 = Suche …)
  const devCodes = () => (typeof Dev !== 'undefined' && Dev.on ? Object.values(DEV_KEYS).flat() : []);
  const handled = () => new Set([...Object.values(KEYS).flat(), ...Controls.allCodes(), ...devCodes()]);

  const press = (code, key) => Input.press(code, key);

  window.addEventListener('keydown', (e) => {
    Input.device = 'keys';
    if (Input.capture) {
      e.preventDefault();
      if (!e.repeat) press(e.code, e.key);
      return;
    }
    if (Input.typing) {
      if (e.ctrlKey || e.metaKey) return;          // Browser-Kürzel nicht abfangen
      e.preventDefault();
      if (!e.isComposing) {
        if (e.key === 'Backspace') Input.typed.push('\b');
        else if (e.key.length === 1) Input.typed.push(e.key);
      }
    } else if (handled().has(e.code)) e.preventDefault();
    if (Input.onAnyKey) Input.onAnyKey(e.code);
    if (!e.repeat) Input.pressed.add(e.code);
    Input.down.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    Input.down.delete(e.code);
  });

  // Maus: nur auf der Belegungsseite „Tastatur + Maus“ zählen Klicks als Neubelegung
  const canvas = document.getElementById('game');

  // Zeigerposition ins Koordinatensystem der Oberfläche umrechnen
  function track(e) {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = (e.clientX - r.left) / r.width * VIEW_W, y = (e.clientY - r.top) / r.height * VIEW_H;
    const m = Input.mouse;
    if (Math.abs(x - m.x) > 0.5 || Math.abs(y - m.y) > 0.5) m.moved = true;
    m.x = x; m.y = y;
    m.inside = x >= 0 && y >= 0 && x < VIEW_W && y < VIEW_H;
  }
  window.addEventListener('mousemove', track);
  document.addEventListener('mouseleave', () => { Input.mouse.inside = false; });

  window.addEventListener('mousedown', (e) => {
    Input.device = 'keys';
    if (Input.onAnyKey) Input.onAnyKey('Mouse' + e.button);
    if (canvas) canvas.focus();
    track(e);
    if (e.button > 4) return;
    e.preventDefault();                            // kein Markieren, kein Mittelklick-Scrollen
    if (Input.capture && !Input.captureMouse) return;
    press('Mouse' + e.button);
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button > 4) return;
    if (e.button >= 3) e.preventDefault();         // Daumentasten: kein Browser-Zurück/Vor
    Input.down.delete('Mouse' + e.button);
  });
  window.addEventListener('auxclick', (e) => { if (e.button >= 1) e.preventDefault(); });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!e.deltaY) return;
    if (Input.capture && !Input.captureMouse) return;
    const code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
    if (Input.capture) press(code);
    else Input.pressed.add(code);                  // Rad hat keinen Haltezustand
  }, { passive: false });

  // Fokusverlust: keine "klebenden" Tasten, Spiel pausieren
  const lost = () => {
    Input.reset();
    if (Input.onBlur) Input.onBlur();
  };
  window.addEventListener('blur', lost);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lost(); });
})();
