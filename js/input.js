'use strict';

/* =========================================================
   Eingabe: Tastenzustand + "in diesem Schritt gedrückt"
   e.code ist layoutunabhängig (QWERTZ/QWERTY/AZERTY-Position)
   ========================================================= */

const Input = {
  down: new Set(),
  pressed: new Set(),
  onBlur: null,
  onAnyKey: null,
  typing: false,        // Texteingabe (Name für die Ruhmeshalle)
  typed: [],            // getippte Zeichen dieses Schritts; '\b' = Löschen

  isDown(codes) { return codes.some((c) => this.down.has(c)); },
  wasPressed(codes) { return codes.some((c) => this.pressed.has(c)); },
  endStep() { this.pressed.clear(); this.typed.length = 0; },
  reset() { this.down.clear(); this.pressed.clear(); this.typed.length = 0; },
};

(function () {
  const handled = new Set(Object.values(KEYS).flat());

  window.addEventListener('keydown', (e) => {
    if (Input.typing) {
      if (e.ctrlKey || e.metaKey) return;          // Browser-Kürzel nicht abfangen
      e.preventDefault();
      if (!e.isComposing) {
        if (e.key === 'Backspace') Input.typed.push('\b');
        else if (e.key.length === 1) Input.typed.push(e.key);
      }
    } else if (handled.has(e.code)) e.preventDefault();
    if (Input.onAnyKey) Input.onAnyKey();
    if (!e.repeat) Input.pressed.add(e.code);
    Input.down.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    Input.down.delete(e.code);
  });

  // Fokusverlust: keine "klebenden" Tasten, Spiel pausieren
  const lost = () => {
    Input.reset();
    if (Input.onBlur) Input.onBlur();
  };
  window.addEventListener('blur', lost);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lost(); });
  window.addEventListener('mousedown', () => { if (Input.onAnyKey) Input.onAnyKey(); });
})();
