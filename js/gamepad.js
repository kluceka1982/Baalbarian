'use strict';

/* =========================================================
   Controller (Gamepad API, Standard-Mapping): Tasten laufen wie die
   Maus als Pseudo-Codes durch Input.down / Input.pressed.
     PadA PadB PadX PadY   – unten / rechts / links / oben (PS: ✕ ○ □ △)
     PadLB PadRB PadLT PadRT, PadView PadMenu, PadL3 PadR3
     PadUp PadDown PadLeft PadRight – Steuerkreuz
     PadLsLeft PadLsRight PadLsUp PadLsDown – linker Stick als Richtungen
   Abgefragt wird einmal je Logikschritt (Pad.poll() am Anfang von step()).
   Die Home-Taste (16) gehört dem System und bleibt unbeachtet.
   ========================================================= */

const PAD_BUTTONS = [
  'PadA', 'PadB', 'PadX', 'PadY', 'PadLB', 'PadRB', 'PadLT', 'PadRT',
  'PadView', 'PadMenu', 'PadL3', 'PadR3', 'PadUp', 'PadDown', 'PadLeft', 'PadRight',
];
const PAD_STICK = { on: 0.55, off: 0.35 };   // Stick: Hysterese gegen Flattern am Rand der Totzone
const PAD_TRIGGER = 0.5;                       // LT / RT gelten ab halbem Weg als gedrückt
const PAD_RUMBLE_MIN = 4;                      // kleinere Erschütterungen (eigene Treffer) rütteln nicht

const Pad = {
  connected: false,
  kind: 'xbox',         // 'xbox' | 'ps' – bestimmt die Tastensymbole
  name: '',
  id: '',
  held: new Set(),      // physisch gehaltene Pad-Codes
  rumbleOn: Store.get('baalbarian.rumble', true) !== false,
  rumbleUntil: 0,
  rumbleLevel: 0,
  onConnect: null,      // fn(name)
  onDisconnect: null,   // fn()

  // erstes verbundenes Pad, bevorzugt mit Standard-Mapping
  pick() {
    let list = [];
    try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { list = []; }
    let best = null;
    for (const gp of list || []) {
      if (!gp || gp.connected === false) continue;
      if (gp.mapping === 'standard') return gp;
      if (!best) best = gp;
    }
    return best;
  },

  identify(gp) {
    if (gp.id === this.id) return;
    this.id = gp.id;
    this.kind = /054c|sony|dualsense|dualshock|playstation/i.test(gp.id) ? 'ps' : 'xbox';
    // „Xbox Wireless Controller (STANDARD GAMEPAD Vendor: …)“ → „Xbox Wireless Controller“
    this.name = gp.id.replace(/\s*\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim().slice(0, 32);
  },

  poll() {
    if (document.hidden) return;
    const gp = this.pick();
    if (!gp) {
      for (const c of this.held) Input.down.delete(c);
      this.held.clear();
      this.connected = false;
      return;
    }
    this.connected = true;
    this.identify(gp);

    const now = new Set();
    gp.buttons.forEach((b, i) => {
      const code = PAD_BUTTONS[i];
      if (!code) return;
      const v = typeof b === 'object' ? b.value : b;
      const pressed = typeof b === 'object' ? b.pressed : v > PAD_TRIGGER;
      if (code === 'PadLT' || code === 'PadRT' ? v > PAD_TRIGGER : pressed) now.add(code);
    });
    const ax = gp.axes || [];
    const dir = (v, neg, pos) => {
      const lim = (code) => (this.held.has(code) ? PAD_STICK.off : PAD_STICK.on);
      if (v <= -lim(neg)) now.add(neg);
      else if (v >= lim(pos)) now.add(pos);
    };
    dir(ax[0] || 0, 'PadLsLeft', 'PadLsRight');
    dir(ax[1] || 0, 'PadLsUp', 'PadLsDown');

    for (const c of this.held) {
      if (!now.has(c)) { this.held.delete(c); Input.down.delete(c); }
    }
    for (const c of now) {
      if (!this.held.has(c)) {
        this.held.add(c);
        Input.device = 'pad';
        Input.press(c);
      } else if (!Input.capture) Input.down.add(c);   // nach Input.reset() wieder gehalten, ohne neu zu zählen
    }
  },

  // Vibration passend zur Bildschirmerschütterung (addShake); nur wenn gerade mit dem Pad gespielt wird
  rumble(m) {
    if (!this.rumbleOn || !this.connected || Input.device !== 'pad' || m < PAD_RUMBLE_MIN) return;
    const gp = this.pick();
    const act = gp && gp.vibrationActuator;
    if (!act || typeof act.playEffect !== 'function') return;
    const s = clamp((m - 2) / 14, 0.2, 1);
    const t = performance.now();
    if (t < this.rumbleUntil && s <= this.rumbleLevel) return;   // stärkerer Effekt läuft noch
    const dur = Math.round(80 + s * 220);
    this.rumbleUntil = t + dur;
    this.rumbleLevel = s;
    try {
      const p = act.playEffect('dual-rumble', { startDelay: 0, duration: dur, strongMagnitude: s, weakMagnitude: Math.min(1, 0.25 + s * 0.6) });
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* manche Pads können nicht vibrieren */ }
  },

  setRumble(on) {
    this.rumbleOn = on;
    Store.set('baalbarian.rumble', on);
    if (on) { this.rumbleUntil = 0; this.rumble(10); }   // kurze Kostprobe
  },
};

(function () {
  window.addEventListener('gamepadconnected', (e) => {
    if (e.gamepad) Pad.identify(e.gamepad);
    if (Pad.onConnect) Pad.onConnect(Pad.name);
  });
  window.addEventListener('gamepaddisconnected', () => {
    // ein anderes Pad kann übernehmen; erst wenn keins mehr da ist, gilt es als getrennt
    for (const c of Pad.held) Input.down.delete(c);
    Pad.held.clear();
    if (Pad.pick()) return;
    Pad.connected = false;
    Pad.id = '';
    if (Input.device === 'pad') Input.device = 'keys';
    if (Pad.onDisconnect) Pad.onDisconnect();
  });
})();
