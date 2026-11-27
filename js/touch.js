'use strict';

/* =========================================================
   Touch-Steuerung (Handy, Tablet): Pointer-Events mit pointerType 'touch'.
   - Im Kampf (Touch.fight()): links ein frei schwebender Stick, unten rechts Knöpfe.
     Stick und Knöpfe liefern feste Touch…-Codes (TOUCH_BINDINGS in js/config.js),
     die wie Tasten durch Input.down / Input.pressed laufen.
   - Sonst (Menüs, Händler, Ruhmeshalle …) ist ein Antippen ein Linksklick: Zeiger an die
     Stelle, Mouse0 gedrückt – so greifen alle Trefferflächen (Hits in js/menu.js).
   Mehrere Finger zugleich: jeder Finger hat eine Rolle, die er bis zum Loslassen behält.
   Mit index.html?touch=1 zählt auch die Maus als Finger (zum Testen am Rechner).
   ========================================================= */

const Touch = {
  fingers: new Map(),   // pointerId → { role: 'stick' | 'btn' | 'tap' | 'dead', x, y, btn }
  held: new Set(),      // gerade gehaltene Touch…-Codes
  stick: null,          // { id, ox, oy, x, y } – Anker und Finger (UI-Einheiten)
  dirs: new Set(),      // gehaltene Stick-Richtungen (Codes)
  lastAt: -1e9,         // letzte Berührung: Maus-Ersatzereignisse danach ignorieren
  dragDy: 0,            // senkrechtes Wischen eines Menü-Fingers seit der letzten Abfrage (UI-Einheiten)
  forceMouse: new URLSearchParams(location.search).get('touch') === '1',
  // von js/game.js gesetzt: Kampf läuft (Knöpfe statt Klick) bzw. ob ein Knopf gerade da ist
  fight: () => false,
  visible: () => true,

  // Maus-Ersatzereignisse kurz nach einer Berührung gehören zu ihr (bzw. immer im Testmodus)
  recent() { return this.forceMouse || performance.now() - this.lastAt < 700; },
  // Handy hochkant: das Spiel bittet ums Drehen (nur bei Touch-Bedienung)
  portrait() { return Controls.touchView() && window.innerHeight > window.innerWidth; },

  buttonAt(x, y) {
    let best = null, bd = Infinity;
    for (const b of TOUCH.buttons) {
      if (!this.visible(b)) continue;
      const d = Math.hypot(x - b.x, y - b.y);
      if (d <= b.r * 1.18 && d < bd) { best = b; bd = d; }   // etwas großzügiger als gezeichnet
    }
    return best;
  },

  // Codes, die die Finger gerade halten
  current() {
    const now = new Set(this.dirs);
    for (const f of this.fingers.values()) {
      if (f.role === 'btn' && f.btn) now.add(TOUCH_BINDINGS[f.btn.id][0]);
    }
    return now;
  },
  // gehaltene Codes mit Input abgleichen (neu = gedrückt, weg = losgelassen)
  sync() {
    const now = this.current();
    for (const c of this.held) {
      if (!now.has(c)) { this.held.delete(c); Input.down.delete(c); }
    }
    for (const c of now) {
      if (!this.held.has(c)) { this.held.add(c); Input.press(c); }
      else Input.down.add(c);   // nach Input.reset() wieder gehalten, ohne neu zu zählen
    }
  },

  // Stick: Auslenkung → Richtungen mit Hysterese; zu weit gezogen, wandert der Anker mit
  moveStick(x, y) {
    const s = this.stick, R = TOUCH.stickR;
    let dx = x - s.ox, dy = y - s.oy;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      s.ox = x - dx / d * R; s.oy = y - dy / d * R;
      dx = x - s.ox; dy = y - s.oy;
    }
    s.x = x; s.y = y;
    const nx = dx / R, ny = dy / R, next = new Set();
    const axis = (v, neg, pos, on, off) => {
      const lim = (c) => (this.dirs.has(c) ? off : on);
      if (v <= -lim(neg)) next.add(neg);
      else if (v >= lim(pos)) next.add(pos);
    };
    axis(nx, 'TouchLeft', 'TouchRight', TOUCH.axisOn, TOUCH.axisOff);
    axis(ny, 'TouchUp', 'TouchDown', TOUCH.vertOn, TOUCH.vertOff);
    this.dirs = next;
  },

  // Antippen als Linksklick (Menüs): Zeiger setzen
  point(x, y) {
    const m = Input.mouse;
    m.x = x; m.y = y; m.moved = true;
    m.inside = x >= 0 && y >= 0 && x < VIEW_W && y < VIEW_H;
  },

  down(id, x, y) {
    const f = { role: 'dead', x, y, ly: y, btn: null };
    this.fingers.set(id, f);
    if (this.portrait()) return;   // hochkant: nur der Drehhinweis, keine Eingabe
    if (this.fight()) {
      const b = this.buttonAt(x, y);
      const spot = Hits.list.some((h) => (h.kind === 'merchant' || h.kind === 'gate')
        && x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h);
      if (b) { f.role = 'btn'; f.btn = b; }
      else if (spot) {
        // Händler oder Tor antippen: hinlaufen bzw. ansprechen (sectionMouse in js/game.js)
        f.role = 'tap';
        this.point(x, y);
        Input.press('Mouse0');
      } else if (x < TOUCH.stickZone && !this.stick) {
        f.role = 'stick';
        this.stick = { id, ox: x, oy: y, x, y };
      } else f.role = 'btn';   // daneben: wird zum Knopf, sobald der Finger auf einen gleitet
    } else {
      f.role = 'tap';
      this.point(x, y);
      if (!(Input.capture && !Input.captureMouse)) Input.press('Mouse0');
    }
    this.sync();
  },

  move(id, x, y) {
    const f = this.fingers.get(id);
    if (!f) return;
    f.x = x; f.y = y;
    if (f.role === 'stick' && this.stick && this.stick.id === id) this.moveStick(x, y);
    else if (f.role === 'btn') f.btn = this.buttonAt(x, y);   // auf den Nachbarknopf gleiten
    else if (f.role === 'tap') { this.dragDy += y - f.ly; this.point(x, y); }
    f.ly = y;
    this.sync();
  },

  up(id) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id);
    if (f.role === 'stick' && this.stick && this.stick.id === id) { this.stick = null; this.dirs = new Set(); }
    if (f.role === 'tap' && ![...this.fingers.values()].some((o) => o.role === 'tap')) Input.down.delete('Mouse0');
    this.sync();
  },

  // Menü-Finger liegt auf (Listen schieben)
  dragging() { return [...this.fingers.values()].some((f) => f.role === 'tap'); },
  // gewischter Weg seit dem letzten Aufruf (positiv = Finger nach unten)
  takeDrag() { const d = this.dragDy; this.dragDy = 0; return d; },

  // einmal je Logikschritt (Anfang von step()): außerhalb des Kampfs halten Stick und Knöpfe nichts
  poll() {
    if (!this.fight()) {
      for (const f of this.fingers.values()) if (f.role === 'btn' || f.role === 'stick') f.role = 'dead';
      this.stick = null;
      this.dirs = new Set();
    }
    if (this.held.size || this.dirs.size) this.sync();
  },

  release() {
    this.fingers.clear();
    this.stick = null;
    this.dirs = new Set();
    for (const c of this.held) Input.down.delete(c);
    this.held.clear();
  },
};

(function () {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  // Handy/Tablet: schon vor der ersten Berührung Touch-Hinweise zeigen
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  if (coarse || Touch.forceMouse) Input.device = 'touch';

  const isTouch = (e) => e.pointerType === 'touch' || (Touch.forceMouse && e.pointerType === 'mouse');
  const pos = (e) => Input.uiPos(e.clientX, e.clientY) || { x: -1, y: -1 };

  canvas.addEventListener('pointerdown', (e) => {
    if (!isTouch(e)) return;
    e.preventDefault();
    Touch.lastAt = performance.now();
    Input.device = 'touch';
    Sfx.init();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ohne Capture geht es auch */ }
    const p = pos(e);
    Touch.down(e.pointerId, p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!isTouch(e) || !Touch.fingers.has(e.pointerId)) return;
    e.preventDefault();
    Touch.lastAt = performance.now();
    const p = pos(e);
    Touch.move(e.pointerId, p.x, p.y);
  });
  const end = (e) => {
    if (!isTouch(e) || !Touch.fingers.has(e.pointerId)) return;
    Touch.lastAt = performance.now();
    Touch.up(e.pointerId);
    // Loslassen zählt im Browser als Nutzergeste: Ton freigeben, gespeichertes Vollbild wiederherstellen
    if (e.type === 'pointerup' && Input.onAnyKey) Input.onAnyKey('Touch');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  // iOS gibt den Ton erst bei touchend frei
  window.addEventListener('touchend', () => Sfx.init(), { passive: true });
  // Doppeltippen und Gesten sollen nicht zoomen oder scrollen
  canvas.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
})();
