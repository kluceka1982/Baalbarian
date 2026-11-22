'use strict';

/* =========================================================
   Eingabe: Tastenzustand + "in diesem Schritt gedrückt"
   e.code ist layoutunabhängig (QWERTZ/QWERTY/AZERTY-Position).
   Maustasten laufen als Pseudo-Codes durch dieselben Sets:
   Mouse0 links, Mouse1 Mitte, Mouse2 rechts, Mouse3/Mouse4 Daumen,
   WheelUp/WheelDown (nur "gedrückt", nie gehalten).
   ========================================================= */

const Input = {
  down: new Set(),
  pressed: new Set(),
  onBlur: null,
  onAnyKey: null,
  typing: false,        // Texteingabe (Name für die Ruhmeshalle)
  typed: [],            // getippte Zeichen dieses Schritts; '\b' = Löschen
  capture: null,        // Neubelegung: nächster Code geht nur hierhin – fn(code, key)
  // Mauszeiger in UI-Einheiten (960×540); moved = in diesem Schritt bewegt (nur dann wählt Hover aus)
  mouse: { x: -1, y: -1, moved: false, inside: false },

  isDown(codes) { return codes.some((c) => this.down.has(c)); },
  wasPressed(codes) { return codes.some((c) => this.pressed.has(c)); },
  endStep() { this.pressed.clear(); this.typed.length = 0; this.mouse.moved = false; },
  reset() { this.down.clear(); this.pressed.clear(); this.typed.length = 0; },
};

const isMouseCode = (c) => /^(Mouse\d|Wheel)/.test(c);

/* ---------- Steuerungsmodus & Tastenbelegung ---------- */
const Controls = {
  mode: 'keyboard',     // 'keyboard' = nur Tastatur, 'mouse' = Tastatur + Maus
  binds: null,          // { keyboard: { aktion: [code|null, code|null] }, mouse: {...} }
  labels: {},           // beim Zuweisen gemerkte Beschriftung je Code (e.key → richtige Taste auf QWERTZ/AZERTY)

  load() {
    const m = Store.get('baalbarian.controlMode', 'keyboard');
    this.mode = CONTROL_MODES.includes(m) ? m : 'keyboard';
    const saved = Store.get('baalbarian.bindings', null);
    this.binds = {};
    for (const mode of CONTROL_MODES) {
      const set = this.binds[mode] = {};
      const missing = [];
      for (const a of ACTIONS) {
        const s = saved && saved[mode] && saved[mode][a];
        const ok = Array.isArray(s) && s.length === 2 && s.every((c) => c === null || typeof c === 'string');
        if (ok) set[a] = s.slice();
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

  // aktive Codes einer Aktion im aktuellen Modus (im Tastaturmodus nie Maus)
  codes(action) {
    return this.binds[this.mode][action].filter((c) => c && (this.mode === 'mouse' || !isMouseCode(c)));
  },
  down(action) { return Input.isDown(this.codes(action)); },
  pressed(action) { return Input.wasPressed(this.codes(action)); },
  // irgendeine der Aktionen gedrückt bzw. gehalten
  anyDown(actions) { return actions.some((a) => this.down(a)); },
  anyPressed(actions) { return actions.some((a) => this.pressed(a)); },
  // wie pressed, aber ohne Maustasten: in Auswahl-Menüs zählt ein Klick nur auf einer Trefferfläche
  pressedKey(action) { return Input.wasPressed(this.codes(action).filter((c) => !isMouseCode(c))); },
  isBound(code) { return ACTIONS.some((a) => this.codes(a).includes(code)); },
  allCodes() { return ACTIONS.flatMap((a) => this.codes(a)); },

  setMode(m) {
    this.mode = m;
    Store.set('baalbarian.controlMode', m);
    Input.reset();
  },
  toggleMode() { this.setMode(CONTROL_MODES[(CONTROL_MODES.indexOf(this.mode) + 1) % CONTROL_MODES.length]); },
  resetMode() {
    for (const a of ACTIONS) this.binds[this.mode][a] = DEFAULT_BINDINGS[this.mode][a].slice();
    this.save();
  },

  // Code zuweisen (null = Platz leeren). Rückgabe: null oder i18n-Schlüssel des Fehlers.
  // movedFrom: Aktion, der der Code dabei weggenommen wurde (sonst null)
  movedFrom: null,
  assign(action, slot, code, key) {
    const set = this.binds[this.mode];
    this.movedFrom = null;
    if (code !== null) {
      if (RESERVED_CODES.includes(code)) return 'toast.bindReserved';
      if (isMouseCode(code) && this.mode !== 'mouse') return 'toast.bindNoMouse';
      if (code.startsWith('Wheel') && HOLD_ACTIONS.includes(action)) return 'toast.bindWheelHold';
      // Konflikt: Code wandert hierher, der alte Platz wird frei
      for (const a of ACTIONS) {
        for (let i = 0; i < 2; i++) {
          if (set[a][i] !== code) continue;
          set[a][i] = null;
          if (a !== action) this.movedFrom = a;
        }
      }
      if (key && key.length === 1 && key !== ' ') this.labels[code] = key.toUpperCase();
    }
    set[action][slot] = code;
    this.save();
    return null;
  },

  // Beschriftung einer Taste (über tr, also sprachabhängig)
  label(code) {
    if (!code) return tr('key.none');
    const ARROWS = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
    if (ARROWS[code]) return ARROWS[code];
    const m = /^Mouse(\d)$/.exec(code);
    if (m) return tr('key.mouse' + m[1]);
    const NAMED = {
      Space: 'key.space', ShiftLeft: 'key.shift', ShiftRight: 'key.shift',
      ControlLeft: 'key.ctrl', ControlRight: 'key.ctrl', AltLeft: 'key.alt', AltRight: 'key.alt',
      Escape: 'key.esc', Enter: 'key.enter', NumpadEnter: 'key.enter',
      Tab: 'key.tab', CapsLock: 'key.caps', Backspace: 'key.backspace', Delete: 'key.delete',
      WheelUp: 'key.wheelUp', WheelDown: 'key.wheelDown',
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
    return code;
  },
  // Beschriftungen einer Aktion (doppelte wie Umschalt links/rechts nur einmal)
  actionLabels(action) {
    return [...new Set(this.codes(action).map((c) => this.label(c)))];
  },
  actionLabel(action) {
    return this.actionLabels(action)[0] || tr('key.none');
  },
};

(function () {
  Controls.load();

  const handled = () => new Set([...Object.values(KEYS).flat(), ...Controls.allCodes()]);

  // gemeinsamer Weg für Taste und Maus: Neubelegung fängt den Code ab
  function press(code, key) {
    if (Input.capture) {
      const fn = Input.capture;
      Input.capture = null;
      fn(code, key);
      return;
    }
    Input.pressed.add(code);
    Input.down.add(code);
  }

  window.addEventListener('keydown', (e) => {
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
    if (Input.onAnyKey) Input.onAnyKey();
    if (!e.repeat) Input.pressed.add(e.code);
    Input.down.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    Input.down.delete(e.code);
  });

  // Maus: im Tastaturmodus zählen Klicks nicht als Neubelegung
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
    if (Input.onAnyKey) Input.onAnyKey();
    if (canvas) canvas.focus();
    track(e);
    if (e.button > 4) return;
    e.preventDefault();                            // kein Markieren, kein Mittelklick-Scrollen
    if (Input.capture && Controls.mode !== 'mouse') return;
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
    if (Input.capture && Controls.mode !== 'mouse') return;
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
