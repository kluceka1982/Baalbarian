'use strict';

/* =========================================================
   Sound: komplett per WebAudio synthetisiert (keine Dateien).
   Wird schon beim Laden gestartet (Musik im Intro); verbietet der Browser
   Ton ohne Eingabe, läuft er ab der ersten Taste/dem ersten Klick.
   Hinweis: "Sfx" statt "Audio", um window.Audio nicht zu überschreiben.
   ========================================================= */

const Sfx = (() => {
  let ac = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
  let muted = Store.get('baalbarian.muted', false);
  // Lautstärke je Bus (0…1 in Schritten von 0,1), multipliziert mit dem Grundpegel
  const vol01 = (v) => (Number.isFinite(v) ? Math.round(Math.min(1, Math.max(0, v)) * 10) / 10 : 1);
  let musicVol = vol01(Store.get('baalbarian.vol.music', 1));
  let sfxVol = vol01(Store.get('baalbarian.vol.sfx', 1));
  const MUSIC_BASE = 0.4, SFX_BASE = 0.9;
  let drumT = 0;
  let bossBeat = 0, creditT = 0, creditStep = 0;   // Bossmusik, Abspann-Thema

  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }

    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ac.destination);

    sfxBus = ac.createGain(); sfxBus.gain.value = SFX_BASE * sfxVol; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = MUSIC_BASE * musicVol; musicBus.connect(master);

    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    startDrone();
  }

  function env(gain, t0, vol, a, dur) {
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + a);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dur);
  }

  function tone(o) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const a = o.a || 0.005;
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + a + o.dur);
    const g = ac.createGain();
    env(g, t0, o.vol || 0.3, a, o.dur);
    let node = osc;
    if (o.lp) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.lp;
      osc.connect(f); node = f;
    }
    node.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + a + o.dur + 0.05);
  }

  function noise(o) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0);
    const a = o.a || 0.004;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = o.ft || 'lowpass';
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + a + o.dur);
    f.Q.value = o.q || 1;
    const g = ac.createGain();
    env(g, t0, o.vol || 0.3, a, o.dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + a + o.dur + 0.05);
  }

  // dumpfer Drohnen-Teppich
  function startDrone() {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 170; lp.Q.value = 4;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ac.createGain(); lfoGain.gain.value = 70;
    lfo.connect(lfoGain); lfoGain.connect(lp.frequency); lfo.start();
    const g = ac.createGain(); g.gain.value = 0.22;
    [[55, 'sawtooth'], [55.4, 'sawtooth'], [27.5, 'sine'], [82.4, 'triangle']].forEach(([f, type]) => {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = f;
      o.connect(lp); o.start();
    });
    lp.connect(g); g.connect(musicBus);
  }

  function drum(delay = 0, vol = 0.45) {
    tone({ f: 70, f2: 36, dur: 0.38, vol, bus: musicBus, delay });
    noise({ ft: 'lowpass', f: 300, dur: 0.08, vol: vol * 0.4, bus: musicBus, delay });
  }

  return {
    init,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      Store.set('baalbarian.muted', muted);
      if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.7, ac.currentTime, 0.03);
      return muted;
    },
    get musicVol() { return musicVol; },
    get sfxVol() { return sfxVol; },
    setMusicVol(v) {
      musicVol = vol01(v);
      Store.set('baalbarian.vol.music', musicVol);
      if (ac) musicBus.gain.setTargetAtTime(MUSIC_BASE * musicVol, ac.currentTime, 0.03);
    },
    setSfxVol(v) {
      sfxVol = vol01(v);
      Store.set('baalbarian.vol.sfx', sfxVol);
      if (ac) sfxBus.gain.setTargetAtTime(SFX_BASE * sfxVol, ac.currentTime, 0.03);
    },
    // Herzschlag-Trommel während des Kampfes; im Bosskampf schneller und mit tiefem Bordun
    update(dt, playing, intensity, boss) {
      if (!ac || !playing) return;
      drumT -= dt;
      if (drumT <= 0) {
        if (boss) {
          drumT = 0.9;
          drum(0, 0.5); drum(0.15, 0.3); drum(0.45, 0.45);
          if ((bossBeat++) % 4 === 0) tone({ type: 'sawtooth', f: 55, dur: 3.4, vol: 0.06, lp: 380, a: 0.3, bus: musicBus });
        } else {
          drumT = Math.max(1.0, 1.7 - intensity * 0.05);
          drum(0, 0.4);
          drum(0.22, 0.28);
        }
      }
    },

    swing()      { noise({ ft: 'bandpass', f: 700, f2: 2600, q: 1.2, dur: 0.17, vol: 0.28 }); },
    kickWhoosh() { noise({ ft: 'lowpass', f: 700, f2: 300, dur: 0.1, vol: 0.2 }); },
    dodge()      { noise({ ft: 'bandpass', f: 380, f2: 1100, q: 0.9, dur: 0.24, vol: 0.22 }); },
    hit() {
      noise({ ft: 'lowpass', f: 1800, f2: 400, dur: 0.12, vol: 0.45 });
      tone({ f: 130, f2: 48, dur: 0.15, vol: 0.5 });
      tone({ type: 'square', f: 220, f2: 70, dur: 0.05, vol: 0.06 });
    },
    // Kriegsaxt: schweres, tiefes Sausen und ein dumpfer Einschlag
    axeSwing()   { noise({ ft: 'bandpass', f: 420, f2: 1500, q: 1.0, dur: 0.26, vol: 0.32 }); },
    axeHit() {
      noise({ ft: 'lowpass', f: 1400, f2: 260, dur: 0.18, vol: 0.5 });
      tone({ f: 100, f2: 34, dur: 0.24, vol: 0.62 });
      tone({ type: 'square', f: 160, f2: 50, dur: 0.07, vol: 0.07 });
    },
    kickHit() {
      tone({ f: 95, f2: 42, dur: 0.13, vol: 0.6 });
      noise({ ft: 'lowpass', f: 450, dur: 0.06, vol: 0.35 });
    },
    clang() {
      tone({ type: 'triangle', f: 1250, dur: 0.28, vol: 0.14 });
      tone({ type: 'square', f: 1870, dur: 0.1, vol: 0.035 });
      noise({ ft: 'highpass', f: 3000, dur: 0.05, vol: 0.2 });
    },
    block() {
      tone({ type: 'triangle', f: 900, dur: 0.2, vol: 0.12 });
      noise({ ft: 'bandpass', f: 2500, dur: 0.06, vol: 0.2 });
    },
    perfectBlock() {
      tone({ type: 'triangle', f: 1400, dur: 0.3, vol: 0.16 });
      tone({ f: 2400, dur: 0.6, vol: 0.1, delay: 0.01 });
      tone({ f: 3600, dur: 0.4, vol: 0.05, delay: 0.02 });
      noise({ ft: 'highpass', f: 4000, dur: 0.05, vol: 0.25 });
    },
    shieldBreak() {
      noise({ ft: 'bandpass', f: 800, f2: 200, dur: 0.3, vol: 0.45 });
      tone({ type: 'sawtooth', f: 320, f2: 80, dur: 0.25, vol: 0.1, lp: 1200 });
    },
    whirl() {
      noise({ ft: 'bandpass', f: 400, f2: 3200, q: 2, dur: 0.6, vol: 0.35 });
      tone({ type: 'sawtooth', f: 110, f2: 440, dur: 0.6, vol: 0.09, lp: 1500 });
    },
    energyFull() {
      tone({ f: 880, dur: 1.2, vol: 0.13 });
      tone({ f: 1320, dur: 0.9, vol: 0.07, delay: 0.04 });
      tone({ f: 1760, dur: 0.7, vol: 0.05, delay: 0.08 });
    },
    playerHurt() {
      tone({ type: 'sawtooth', f: 170, f2: 70, dur: 0.25, vol: 0.18, lp: 900 });
      noise({ ft: 'lowpass', f: 900, dur: 0.18, vol: 0.35 });
    },
    enemyDie(big) {
      noise({ ft: 'lowpass', f: 1400, f2: 180, dur: big ? 0.8 : 0.5, vol: 0.3 });
      tone({ f: big ? 140 : 220, f2: 40, dur: big ? 0.6 : 0.4, vol: 0.25 });
    },
    enemyWindup(unblockable) {
      tone({ type: 'triangle', f: 520, f2: 760, dur: 0.1, vol: 0.05 });
      if (unblockable) tone({ type: 'sawtooth', f: 90, f2: 140, dur: 0.45, vol: 0.14, lp: 600 });
    },
    // Fernangriff: Klang je Geschoss (arrow, venom, poison, spear, fire)
    shoot(kind) {
      switch (kind) {
        case 'venom':    // Spinne spuckt
          noise({ ft: 'bandpass', f: 1600, f2: 600, q: 2, dur: 0.12, vol: 0.18 });
          tone({ type: 'triangle', f: 260, f2: 120, dur: 0.08, vol: 0.06 });
          break;
        case 'poison':   // Hexe schleudert eine Giftkugel
          tone({ type: 'sine', f: 180, f2: 420, dur: 0.18, vol: 0.1 });
          noise({ ft: 'bandpass', f: 900, q: 3, dur: 0.15, vol: 0.12 });
          break;
        case 'spear':    // Wurfspeer
          noise({ ft: 'bandpass', f: 500, f2: 1600, q: 1, dur: 0.16, vol: 0.22 });
          break;
        case 'fire':     // Feuerball faucht
          noise({ ft: 'lowpass', f: 2400, f2: 500, dur: 0.3, vol: 0.3 });
          tone({ type: 'sawtooth', f: 90, f2: 160, dur: 0.25, vol: 0.06, lp: 700 });
          break;
        default:         // Bogen
          tone({ type: 'triangle', f: 320, f2: 140, dur: 0.08, vol: 0.1 });
          noise({ ft: 'highpass', f: 2200, dur: 0.1, vol: 0.12 });
      }
    },
    jump() { noise({ ft: 'lowpass', f: 600, dur: 0.08, vol: 0.12 }); },
    land() { tone({ f: 90, f2: 50, dur: 0.07, vol: 0.18 }); },
    denied() { tone({ type: 'square', f: 140, dur: 0.07, vol: 0.04 }); },
    select() {
      tone({ type: 'triangle', f: 330, dur: 0.15, vol: 0.12 });
      tone({ type: 'triangle', f: 495, dur: 0.25, vol: 0.1, delay: 0.09 });
    },
    waveStart() {
      drum(0, 0.6); drum(0.32, 0.6); drum(0.64, 0.8);
      tone({ type: 'sawtooth', f: 98, dur: 1.3, vol: 0.07, lp: 500, a: 0.2, delay: 0.6 });
      tone({ type: 'sawtooth', f: 146.8, dur: 1.1, vol: 0.05, lp: 500, a: 0.2, delay: 0.6 });
    },
    waveClear() {
      tone({ type: 'triangle', f: 196, dur: 0.9, vol: 0.1, a: 0.05 });
      tone({ type: 'triangle', f: 293.7, dur: 0.9, vol: 0.08, a: 0.05, delay: 0.12 });
      tone({ type: 'triangle', f: 392, dur: 1.1, vol: 0.07, a: 0.05, delay: 0.24 });
    },
    // Blutsegen angenommen: dunkler Moll-Akkord mit Glockenschlag
    boon() {
      drum(0, 0.5);
      tone({ type: 'sawtooth', f: 110, dur: 1.2, vol: 0.08, lp: 700, a: 0.03 });
      tone({ type: 'triangle', f: 130.8, dur: 1.1, vol: 0.09, a: 0.03, delay: 0.05 });
      tone({ type: 'triangle', f: 164.8, dur: 1.0, vol: 0.08, a: 0.03, delay: 0.1 });
      tone({ f: 659, dur: 1.4, vol: 0.07, delay: 0.12 });
      tone({ f: 988, dur: 1.0, vol: 0.04, delay: 0.16 });
    },
    // Münze eingesammelt: heller Ping, leicht variiert (große Münze tiefer und voller)
    coin(big) {
      const f = (big ? 1320 : 1760) * (0.96 + Math.random() * 0.08);
      tone({ type: 'square', f, dur: 0.05, vol: 0.025 });
      tone({ type: 'triangle', f: f * 1.5, dur: big ? 0.22 : 0.14, vol: big ? 0.08 : 0.06, delay: 0.04 });
    },
    // Kauf beim Händler: Münzklimpern über einem tiefen Akkord
    buy() {
      [0, 0.05, 0.11, 0.16].forEach((d, i) => tone({ type: 'triangle', f: 1500 + i * 220 + Math.random() * 120, dur: 0.12, vol: 0.06, delay: d }));
      noise({ ft: 'highpass', f: 5000, dur: 0.12, vol: 0.12 });
      tone({ type: 'triangle', f: 146.8, dur: 0.6, vol: 0.09, a: 0.02, delay: 0.05 });
      tone({ type: 'triangle', f: 220, dur: 0.5, vol: 0.06, a: 0.02, delay: 0.08 });
    },
    // Heiltrank: drei Gluckser, dann ein warmer Ton
    potion() {
      [0, 0.1, 0.2].forEach((d) => tone({ type: 'sine', f: 240 + Math.random() * 60, f2: 520, dur: 0.07, vol: 0.12, delay: d }));
      noise({ ft: 'bandpass', f: 600, q: 4, dur: 0.3, vol: 0.08 });
      tone({ type: 'triangle', f: 392, dur: 0.6, vol: 0.07, a: 0.05, delay: 0.3 });
      tone({ type: 'triangle', f: 587, dur: 0.5, vol: 0.05, a: 0.05, delay: 0.36 });
    },
    // Händler erscheint / geht: Glöckchen an der Laterne
    merchant() {
      tone({ f: 1046, dur: 0.9, vol: 0.06 });
      tone({ f: 1568, dur: 0.7, vol: 0.04, delay: 0.12 });
      tone({ f: 1318, dur: 0.8, vol: 0.04, delay: 0.26 });
      noise({ ft: 'lowpass', f: 900, f2: 200, dur: 0.5, vol: 0.1 });
    },
    // Tor zum nächsten Abschnitt: tiefes Brummen, darüber aufsteigender Hall
    gate() {
      tone({ type: 'sawtooth', f: 55, f2: 82, dur: 1.2, vol: 0.12, lp: 400, a: 0.08 });
      tone({ type: 'triangle', f: 220, f2: 660, dur: 0.9, vol: 0.06, a: 0.1, delay: 0.1 });
      tone({ f: 880, f2: 1320, dur: 0.7, vol: 0.03, a: 0.15, delay: 0.3 });
      noise({ ft: 'bandpass', f: 300, f2: 2400, q: 2, dur: 1.0, vol: 0.12, a: 0.1 });
    },
    /* --- Gegner-Eigenheiten (js/traits.js) --- */
    // Werwolf setzt nach: kurzes, steigendes Heulen
    howl() {
      tone({ type: 'sawtooth', f: 320, f2: 620, dur: 0.35, vol: 0.06, lp: 1400, a: 0.06 });
      tone({ type: 'triangle', f: 480, f2: 900, dur: 0.3, vol: 0.05, a: 0.05, delay: 0.04 });
    },
    // Moderhüne stampft: dumpfer Schlag mit Erdrollen
    stomp() {
      tone({ f: 60, f2: 28, dur: 0.5, vol: 0.6 });
      noise({ ft: 'lowpass', f: 380, f2: 90, dur: 0.7, vol: 0.4 });
    },
    // Erdspalter des Barbaren: Sturzpfeifen, dann Aufprall mit Gesteinsbersten
    smashDive() { noise({ ft: 'bandpass', f: 900, f2: 2400, q: 0.9, dur: 0.16, vol: 0.18 }); },
    smash() {
      tone({ f: 70, f2: 26, dur: 0.55, vol: 0.65 });
      noise({ ft: 'lowpass', f: 1400, f2: 80, dur: 0.7, vol: 0.5 });
      tone({ type: 'triangle', f: 220, f2: 90, dur: 0.18, vol: 0.12, delay: 0.02 });
    },
    // Moorleiche versinkt / bricht hervor
    burrow() {
      noise({ ft: 'lowpass', f: 700, f2: 150, dur: 0.45, vol: 0.25 });
      tone({ f: 160, f2: 70, dur: 0.4, vol: 0.1 });
    },
    emerge() {
      noise({ ft: 'bandpass', f: 300, f2: 1400, q: 1.2, dur: 0.35, vol: 0.3 });
      tone({ type: 'triangle', f: 90, f2: 220, dur: 0.3, vol: 0.14 });
    },
    // Schwanzfeger: tiefes Fauchen über den Boden
    sweep() { noise({ ft: 'bandpass', f: 260, f2: 900, q: 0.8, dur: 0.3, vol: 0.32 }); },
    // Moortroll beginnt zu heilen: leises, feuchtes Gluckern
    regen() {
      tone({ f: 330, f2: 500, dur: 0.18, vol: 0.05 });
      tone({ f: 420, f2: 640, dur: 0.18, vol: 0.04, delay: 0.12 });
    },
    // Schwarzgoblin springt davon
    evade() {
      noise({ ft: 'highpass', f: 1800, dur: 0.12, vol: 0.14 });
      tone({ type: 'square', f: 700, f2: 1100, dur: 0.08, vol: 0.03 });
    },
    // Schildstoß: Anlauf mit Metallscheppern
    bash() {
      noise({ ft: 'bandpass', f: 400, f2: 1200, q: 1, dur: 0.3, vol: 0.25 });
      tone({ type: 'triangle', f: 700, dur: 0.18, vol: 0.08, delay: 0.05 });
    },
    // Lunte zischt / Explosion
    fuse() { noise({ ft: 'highpass', f: 4000, f2: 2500, dur: 0.45, vol: 0.08 }); },
    boom() {
      tone({ f: 80, f2: 30, dur: 0.6, vol: 0.55 });
      noise({ ft: 'lowpass', f: 1800, f2: 120, dur: 0.8, vol: 0.5 });
    },
    // Kriegsschrei des Ork-Kriegsherrn
    roar() {
      tone({ type: 'sawtooth', f: 110, f2: 75, dur: 0.9, vol: 0.14, lp: 700, a: 0.05 });
      tone({ type: 'sawtooth', f: 165, f2: 110, dur: 0.8, vol: 0.08, lp: 900, a: 0.05 });
      noise({ ft: 'bandpass', f: 500, q: 1, dur: 0.8, vol: 0.18, a: 0.05 });
    },
    // Feuersäule bricht aus dem Boden
    pillar() {
      noise({ ft: 'bandpass', f: 600, f2: 2600, q: 0.8, dur: 0.5, vol: 0.32 });
      tone({ type: 'sawtooth', f: 90, f2: 180, dur: 0.4, vol: 0.08, lp: 600 });
    },
    // Ansturm des Gehörnten Schlächters
    charge() {
      tone({ type: 'sawtooth', f: 70, f2: 140, dur: 0.5, vol: 0.14, lp: 500 });
      noise({ ft: 'lowpass', f: 600, dur: 0.9, vol: 0.25, a: 0.05 });
    },
    // Brand / Gift am Barbaren
    burn() { noise({ ft: 'bandpass', f: 1200, f2: 3000, q: 0.7, dur: 0.4, vol: 0.18 }); },
    poison() {
      tone({ f: 240, f2: 160, dur: 0.15, vol: 0.06 });
      tone({ f: 300, f2: 200, dur: 0.15, vol: 0.05, delay: 0.1 });
    },
    // Wellen-Ereignis: tiefer Gong mit dunklem Nachhall
    omen() {
      noise({ ft: 'lowpass', f: 600, f2: 120, dur: 0.6, vol: 0.18 });
      tone({ type: 'triangle', f: 73.4, dur: 2.2, vol: 0.16, a: 0.005 });
      tone({ f: 146.8, dur: 1.8, vol: 0.08, a: 0.005, delay: 0.01 });
      tone({ f: 220.6, dur: 1.4, vol: 0.05, a: 0.005, delay: 0.015 });   // leicht verstimmt: metallisch
      tone({ type: 'sawtooth', f: 55, dur: 1.6, vol: 0.05, lp: 300, a: 0.3, delay: 0.2 });
    },
    // Knochenwürfel rollen
    dice() {
      [0, 0.06, 0.13, 0.17, 0.24].forEach((d) => noise({ ft: 'bandpass', f: 1800 + Math.random() * 1200, q: 6, dur: 0.03, vol: 0.25, delay: d }));
    },
    // Studio-Intro: heller Glockenping mit Nachhall (nur bei freigeschaltetem Ton, sonst klänge er verspätet nach)
    ping() {
      if (!ac || ac.state !== 'running') return;
      noise({ ft: 'highpass', f: 6000, dur: 0.03, vol: 0.18 });
      tone({ type: 'triangle', f: 1568, dur: 0.06, vol: 0.12, a: 0.002 });
      tone({ f: 1568, dur: 1.4, vol: 0.2, a: 0.003 });
      tone({ f: 2352, dur: 0.9, vol: 0.07, a: 0.003, delay: 0.005 });
      tone({ f: 3136, dur: 0.55, vol: 0.05, a: 0.003, delay: 0.01 });
      tone({ f: 4704, dur: 0.25, vol: 0.025, a: 0.003, delay: 0.012 });
      tone({ f: 1570, dur: 1.1, vol: 0.06, a: 0.02, delay: 0.16 });   // leises Echo, minimal verstimmt
    },
    gameOver() {
      tone({ type: 'sawtooth', f: 110, f2: 41, dur: 2.2, vol: 0.14, lp: 600, a: 0.05 });
      drum(0, 0.8); drum(0.5, 0.6); drum(1.2, 0.5);
    },

    /* ---- Bosse (js/bosses.js) ---- */
    // Auftritt: tiefes Brüllen über dumpfen Schlägen
    bossRoar() {
      drum(0, 0.9); drum(0.3, 0.8); drum(0.6, 1.0);
      tone({ type: 'sawtooth', f: 70, f2: 46, dur: 1.6, vol: 0.2, lp: 420, a: 0.2 });
      tone({ type: 'sawtooth', f: 104, f2: 69, dur: 1.4, vol: 0.12, lp: 500, a: 0.25, delay: 0.05 });
      noise({ ft: 'bandpass', f: 300, f2: 120, q: 0.8, dur: 1.4, vol: 0.32, a: 0.15 });
    },
    // Phasenwechsel: Glocke, Riss, Brüllen
    bossPhase() {
      tone({ f: 196, dur: 1.6, vol: 0.14, a: 0.003 });
      tone({ f: 293.7, dur: 1.4, vol: 0.08, a: 0.003, delay: 0.02 });
      noise({ ft: 'lowpass', f: 1600, f2: 120, dur: 0.9, vol: 0.5 });
      tone({ type: 'sawtooth', f: 82, f2: 55, dur: 1.2, vol: 0.18, lp: 500, a: 0.1, delay: 0.2 });
      drum(0.1, 0.9);
    },
    // Tod eines Bosses: langes Grollen, absteigender Schrei
    bossDie() {
      tone({ type: 'sawtooth', f: 160, f2: 30, dur: 2.6, vol: 0.2, lp: 700, a: 0.05 });
      noise({ ft: 'lowpass', f: 2200, f2: 90, dur: 2.4, vol: 0.5, a: 0.02 });
      drum(0, 1.0); drum(0.45, 0.9); drum(0.9, 0.8); drum(1.6, 0.7);
      tone({ type: 'triangle', f: 392, dur: 2.0, vol: 0.08, a: 0.4, delay: 1.0 });
      tone({ type: 'triangle', f: 587, dur: 2.0, vol: 0.06, a: 0.4, delay: 1.2 });
    },
    // Geschoss zurückgetreten
    kickBack() {
      tone({ f: 110, f2: 220, dur: 0.12, vol: 0.5 });
      noise({ ft: 'bandpass', f: 600, f2: 2400, q: 1.2, dur: 0.2, vol: 0.35 });
      tone({ type: 'triangle', f: 880, dur: 0.18, vol: 0.08, delay: 0.03 });
    },
    // Abspann: langsame Moll-Arpeggien (normal), Dur in Gold (Thron), helle Quinten im Morgen (zerschlagen)
    creditsTheme(dt, kind) {
      if (!ac) return;
      creditT -= dt;
      if (creditT > 0) return;
      const SCALES = {
        normal: [110, 130.8, 164.8, 196, 164.8, 130.8],
        throne: [130.8, 164.8, 196, 261.6, 196, 164.8],
        shatter: [146.8, 220, 293.7, 329.6, 293.7, 220],
      };
      const sc = SCALES[kind] || SCALES.normal;
      const f = sc[creditStep % sc.length];
      tone({ type: 'triangle', f, dur: 1.4, vol: 0.09, a: 0.05, bus: musicBus });
      tone({ type: 'sine', f: f * 2, dur: 1.0, vol: 0.04, a: 0.05, bus: musicBus, delay: 0.02 });
      if (creditStep % 6 === 0) {
        tone({ type: 'sawtooth', f: sc[0] / 2, dur: 3.2, vol: 0.06, lp: 500, a: 0.4, bus: musicBus });
        drum(0, 0.35);
      }
      creditStep++;
      creditT = 0.55;
    },
  };
})();
