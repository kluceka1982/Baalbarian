'use strict';

/* =========================================================
   Sound: komplett per WebAudio synthetisiert (das Spiel lädt keine Dateien).
   Audiodateien gibt es nur als Export: Musik (renderTrack, tools/music-export.html) und Effekte (renderSfx, tools/sfx-export.html).
   Wird schon beim Laden gestartet. Verbietet der Browser Ton ohne Eingabe,
   gibt ihn der Klick/Tastendruck frei, der den Ladebildschirm (js/loader.js) beendet;
   ohne Ladebildschirm bittet der Startbildschirm (Zustand WAKE) darum.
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
  let creditT = 0, creditStep = 0;                 // Abspann-Thema
  let trackLp = null, muffleG = null, drone = null; // Musik-Kette (siehe unten: Abschnitte und Bosse)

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
    // Themen: je Track ein eigener Gain → gemeinsamer Tiefpass/Dämpfer (Pause, Menüs im Lauf) → Musik-Bus
    muffleG = ac.createGain(); muffleG.connect(musicBus);
    trackLp = ac.createBiquadFilter(); trackLp.type = 'lowpass'; trackLp.frequency.value = 16000; trackLp.connect(muffleG);

    noiseBuf = makeNoise();
    drone = startDrone();
  }

  function makeNoise() {
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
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
    if (o.vib) {          // Vibrato: [Hz, Tiefe relativ zur Frequenz]
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = o.vib[0]; lg.gain.value = o.f * o.vib[1];
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t0); lfo.stop(t0 + a + o.dur + 0.05);
    }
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
    src.loop = true;          // Puffer ist nur 1 s lang: lange Geräusche (Bosstod 2,4 s) sonst hart abgeschnitten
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

  // dumpfer Drohnen-Teppich; folgt dem Grundton des laufenden Themas (tuneDrone)
  const DRONE = [[1, 'sawtooth'], [1.0073, 'sawtooth'], [0.5, 'sine'], [1.498, 'triangle']];
  function startDrone() {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 170; lp.Q.value = 4;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ac.createGain(); lfoGain.gain.value = 70;
    lfo.connect(lfoGain); lfoGain.connect(lp.frequency); lfo.start();
    const g = ac.createGain(); g.gain.value = 0.22;
    const oscs = DRONE.map(([k, type]) => {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = 55 * k;
      o.connect(lp); o.start();
      return o;
    });
    lp.connect(g); g.connect(musicBus);
    return { oscs, lp, g, lfo };
  }

  function droneRoot(T) {
    let r = T ? T.root : 55;
    while (r > 62) r /= 2;
    while (r < 40) r *= 2;
    return r;
  }

  function tuneDrone(T) {
    if (!drone) return;
    const r = droneRoot(T);
    const now = ac.currentTime;
    drone.oscs.forEach((o, i) => o.frequency.setTargetAtTime(r * DRONE[i][0], now, 0.6));
    drone.lp.frequency.setTargetAtTime(T && T.boss ? 260 : 170, now, 0.6);
    drone.g.gain.setTargetAtTime(T && T.boss ? 0.18 : 0.22, now, 0.6);
  }

  function drum(delay = 0, vol = 0.45) {
    tone({ f: 70, f2: 36, dur: 0.38, vol, bus: musicBus, delay });
    noise({ ft: 'lowpass', f: 300, dur: 0.08, vol: vol * 0.4, bus: musicBus, delay });
  }

  /* =========================================================
     Musik: je Abschnitt und je Boss ein eigenes Thema.
     Ein Schrittsequenzer plant Noten taktgenau voraus (ac.currentTime),
     unabhängig von der Bildrate. Ein Thema besteht aus Spuren:
       i     Instrument (INST)        p   Muster, ein Zeichen je Schritt ('|' nur zur Gliederung)
       v     Lautstärke               L   ab welcher Schicht die Spur einsetzt
       o     Oktave                   len Notenlänge in Schritten
       rel   folgt dem Akkord des Takts (prog)
       semi  Muster sind Halbtöne über dem Akkordgrundton statt Tonleiterstufen
       chord spielt diese Stufen zusammen (Flächen)
       sh    Versatz in Schritten (Kanon)
     Trommeln: 'x' voll, 'o' leise. Töne: 0–9, a–e = Stufe 0–14.
     Schicht: in Abschnitten die Welle im Abschnitt (0–4), bei Bossen die Phase
     (jede Phase zusätzlich 6 % schneller, up = Transposition je Phase).
     ========================================================= */
  const MODES = {
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    locrian: [0, 1, 3, 5, 6, 8, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    major: [0, 2, 4, 5, 7, 9, 11],
  };

  let tb = null;   // Bus des Themas, das gerade Noten plant
  const DRUMS = new Set(['kick', 'taiko', 'snare', 'tom', 'hat', 'anvil', 'surf', 'clap', 'frame', 'tick', 'gust']);
  const INST = {
    kick(d, f, v) {
      tone({ f: 70, f2: 36, dur: 0.34, vol: v, bus: tb, delay: d });
      noise({ ft: 'lowpass', f: 300, dur: 0.06, vol: v * 0.4, bus: tb, delay: d });
    },
    // große Kriegstrommel
    taiko(d, f, v) {
      tone({ f: 58, f2: 30, dur: 0.6, vol: v, bus: tb, delay: d });
      noise({ ft: 'lowpass', f: 420, f2: 120, dur: 0.25, vol: v * 0.5, bus: tb, delay: d });
    },
    snare(d, f, v) {
      noise({ ft: 'bandpass', f: 1700, q: 0.7, dur: 0.14, vol: v, bus: tb, delay: d });
      tone({ type: 'triangle', f: 190, f2: 120, dur: 0.07, vol: v * 0.5, bus: tb, delay: d });
    },
    tom(d, f, v) {
      tone({ f: 120, f2: 70, dur: 0.24, vol: v, bus: tb, delay: d });
      noise({ ft: 'lowpass', f: 600, dur: 0.05, vol: v * 0.3, bus: tb, delay: d });
    },
    hat(d, f, v) { noise({ ft: 'highpass', f: 6500, dur: 0.035, vol: v, bus: tb, delay: d }); },
    // Brandung: ein Brecher schwillt an und läuft aus (Wrackküste)
    surf(d, f, v) {
      noise({ ft: 'lowpass', f: 260, f2: 1300, dur: 2.4, vol: v, a: 0.9, bus: tb, delay: d });
      noise({ ft: 'highpass', f: 2400, f2: 1400, dur: 1.6, vol: v * 0.25, a: 0.8, bus: tb, delay: d + 0.4 });
    },
    // Sturmbö: heulender Wind, der anschwillt und wieder abflaut (Draugmar)
    gust(d, f, v) {
      noise({ ft: 'bandpass', f: 380, f2: 1700, q: 3, dur: 1.4, vol: v, a: 0.5, bus: tb, delay: d });
    },
    // Pestklapper: Holzbrettchen, die drei Mal nachschlagen (Rattenkönig)
    clap(d, f, v) {
      for (const [x, k] of [[0, 1], [0.028, 0.65], [0.054, 0.4]]) {
        noise({ ft: 'bandpass', f: 2300, q: 5, dur: 0.03, vol: v * k, bus: tb, delay: d + x });
        tone({ type: 'triangle', f: 820, dur: 0.025, vol: v * k * 0.5, bus: tb, delay: d + x });
      }
    },
    // Rahmentrommel: kurzer, tiefer Bauch und ein trockener Schlag aufs Fell (Dünenschlund)
    frame(d, f, v) {
      tone({ f: 105, f2: 68, dur: 0.22, vol: v, bus: tb, delay: d });
      noise({ ft: 'bandpass', f: 1100, q: 1.5, dur: 0.06, vol: v * 0.6, bus: tb, delay: d });
    },
    // Uhrwerk: hartes, kurzes Ticken (Malakar)
    tick(d, f, v) {
      tone({ type: 'triangle', f: 2600, dur: 0.018, vol: v, bus: tb, delay: d });
      noise({ ft: 'highpass', f: 5000, dur: 0.012, vol: v * 0.7, bus: tb, delay: d });
    },
    // Amboss der Orkschmiede
    anvil(d, f, v) {
      tone({ type: 'triangle', f: 1180, dur: 0.5, vol: v, bus: tb, delay: d });
      tone({ f: 2950, dur: 0.3, vol: v * 0.4, bus: tb, delay: d });
      noise({ ft: 'highpass', f: 3500, dur: 0.03, vol: v * 1.2, bus: tb, delay: d });
    },
    bass(d, f, v, len) { tone({ type: 'sawtooth', f, dur: len, vol: v, lp: 420, a: 0.01, bus: tb, delay: d }); },
    sub(d, f, v, len) {
      tone({ f, dur: len, vol: v, a: 0.01, bus: tb, delay: d });
      tone({ type: 'sawtooth', f, dur: len * 0.8, vol: v * 0.35, lp: 240, a: 0.01, bus: tb, delay: d });
    },
    grit(d, f, v, len) { tone({ type: 'square', f, dur: len, vol: v, lp: 700, a: 0.005, bus: tb, delay: d }); },
    pluck(d, f, v) {
      tone({ type: 'triangle', f, dur: 0.3, vol: v, a: 0.003, bus: tb, delay: d });
      tone({ f: f * 2, dur: 0.12, vol: v * 0.4, a: 0.003, bus: tb, delay: d });
    },
    flute(d, f, v, len) {
      tone({ f, dur: len, vol: v, a: 0.07, vib: [5.5, 0.012], bus: tb, delay: d });
      noise({ ft: 'bandpass', f: f * 2, q: 6, dur: len * 0.6, vol: v * 0.25, a: 0.05, bus: tb, delay: d });
    },
    horn(d, f, v, len) { tone({ type: 'sawtooth', f, dur: len, vol: v, lp: 700, a: 0.18, bus: tb, delay: d }); },
    // Nebelhorn: tiefer, rauer Stoß mit Unteroktave, der am Ende leicht absackt
    fog(d, f, v, len) {
      tone({ type: 'sawtooth', f, f2: f * 0.96, dur: len, vol: v, lp: 420, a: 0.22, bus: tb, delay: d });
      tone({ type: 'square', f: f / 2, f2: f * 0.48, dur: len, vol: v * 0.5, lp: 220, a: 0.25, bus: tb, delay: d });
    },
    // Blechbläser: zwei leicht verstimmte Sägezähne, heller und härter angeblasen als das Horn
    brass(d, f, v, len) {
      for (const k of [0.997, 1.003]) tone({ type: 'sawtooth', f: f * k, dur: len, vol: v, lp: 2200, a: 0.035, vib: [5.5, 0.004], bus: tb, delay: d });
    },
    bow(d, f, v, len) { tone({ type: 'sawtooth', f, dur: len, vol: v, lp: 1200, a: 0.05, vib: [5, 0.008], bus: tb, delay: d }); },
    trem(d, f, v, len) { tone({ type: 'sawtooth', f, dur: len, vol: v, lp: 1500, a: 0.01, bus: tb, delay: d }); },
    organ(d, f, v, len) {
      tone({ type: 'square', f, dur: len, vol: v, lp: 1600, a: 0.02, bus: tb, delay: d });
      tone({ type: 'square', f: f * 2, dur: len, vol: v * 0.35, lp: 2400, a: 0.02, bus: tb, delay: d });
    },
    choir(d, f, v, len) {
      for (const k of [0.994, 1, 1.007]) tone({ type: 'sawtooth', f: f * k, dur: len, vol: v, lp: 1000, a: 0.3, vib: [4.5, 0.006], bus: tb, delay: d });
    },
    pad(d, f, v, len) {
      for (const k of [0.996, 1.004]) tone({ type: 'triangle', f: f * k, dur: len, vol: v, a: 0.4, vib: [0.35, 0.01], bus: tb, delay: d });
    },
    // Totenglocke; in der Aschenacht dumpfer (ohne helle Obertöne)
    bell(d, f, v) {
      const ash = tierMode === 1 || tierMode === 3, lp = ash ? 520 : 0;
      tone({ f, dur: 2.4, vol: v * (ash ? 1.2 : 1), a: 0.003, lp, bus: tb, delay: d });
      tone({ f: f * 2.76, dur: 1.0, vol: v * 0.4, a: 0.003, lp, bus: tb, delay: d });
      if (!ash) tone({ f: f * 5.4, dur: 0.4, vol: v * 0.2, a: 0.003, bus: tb, delay: d });
    },
  };

  const TRACKS = {
    /* ---- Abschnitte: düster, getragen; je Welle im Abschnitt kommt eine Schicht dazu ---- */
    // Blutruinen: d-Moll, schwere Kriegstrommeln, Cello-Ostinato, ferne Totenglocke
    ruins: { bpm: 84, div: 4, root: 73.42, scale: 'minor', prog: [0, 5, 3, 4], parts: [
      { i: 'taiko', p: 'x.......x..o....', v: 0.55 },
      { i: 'bass', p: '0...0...0..0..4.', v: 0.13, len: 3, rel: 1 },
      { i: 'tom', p: '....o.......o.o.', v: 0.28, L: 1 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'bow', p: '4.......3...2...|0.......2...3...|4...5...4...3...|2.......1...0...', v: 0.06, len: 4, o: 2, L: 2 },
      { i: 'hat', p: '..o...o...o...o.', v: 0.05, L: 3 },
      { i: 'bell', p: '0...............|................', v: 0.07, o: 2, L: 4 },
    ] },
    // Finsterwald: a-phrygisch, schleppender Dreiertakt wie ein Totentanz, kriechende Halbtöne
    // (A–B♭–A–E°), klagende Flöte um die kleine Sekunde, tiefe Hörner, nervöses Streichertremolo
    forest: { bpm: 72, div: 3, root: 110, scale: 'phrygian', prog: [0, 1, 0, 4], parts: [
      { i: 'taiko', p: 'x.....x.....', v: 0.5 },
      { i: 'bass', p: '0.....0..1..', v: 0.12, len: 5, rel: 1, o: -1 },
      { i: 'tom', p: '.........o.o', v: 0.22, L: 1 },
      { i: 'pluck', p: '4..3..1..0..', v: 0.05, rel: 1, L: 1 },
      { i: 'flute', p: '4.....3..1..|1...........|0.....1..3..|1.....0.....', v: 0.06, len: 5, o: 1, L: 2 },
      { i: 'trem', p: '000000000000', v: 0.016, rel: 1, L: 3 },
      { i: 'horn', p: '0...........', v: 0.05, len: 10, rel: 1, o: -1, L: 4 },
    ] },
    // Totenmoor: e-lokrisch, schleppender Herzschlag, schwankende Fläche, tropfendes Pizzicato
    swamp: { bpm: 70, div: 4, root: 82.41, scale: 'locrian', prog: [0, 1, 0, 5], parts: [
      { i: 'kick', p: 'x..o............', v: 0.45 },
      { i: 'sub', p: '0...........0.1.', v: 0.14, len: 6, rel: 1 },
      { i: 'pad', p: '0...............', v: 0.05, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'pluck', p: '..4.......2.....|......6.....1...', v: 0.05, o: 2, L: 2 },
      { i: 'horn', p: '........0.......|................', v: 0.06, len: 10, rel: 1, L: 3 },
      { i: 'bell', p: '0...............|................|................|................', v: 0.06, o: 1, L: 4 },
    ] },
    // Schwarze Stollen: cis-phrygisch, Stammestrommeln, Amboss der Orkschmiede, kratziger Bass
    cave: { bpm: 108, div: 4, root: 69.3, scale: 'phrygian', prog: [0, 1, 0, 6], parts: [
      { i: 'taiko', p: 'x.....x.x.......', v: 0.5 },
      { i: 'grit', p: '0.0.0..00.0.1.0.', v: 0.05, len: 1.5, rel: 1 },
      { i: 'tom', p: '....x.......x.o.', v: 0.28, L: 1 },
      { i: 'anvil', p: '....x.......x...', v: 0.045, L: 2 },
      { i: 'organ', p: '0.......1.......|3...1...0.......|0.......1...3...|4...3...1...0...', v: 0.035, len: 4, o: 1, L: 3 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.035, L: 3 },
      { i: 'anvil', p: '..x.............|..........x.....', v: 0.03, L: 4 },
    ] },
    /* ---- Zerbrochene Reiche (v0.7.3) ---- */
    // Krähenfriedhof: h-harmonisch Moll, Orgelbordun, verstimmte Spieluhr, gemurmelter Grabgesang, ab der vierten Welle eine ferne Glocke
    graveyard: { bpm: 66, div: 4, root: 61.74, scale: 'harmonic', prog: [0, 5, 3, 4], parts: [
      { i: 'organ', p: '0...............', v: 0.05, len: 16, rel: 1, chord: [0, 4] },
      { i: 'tom', p: 'x...........o...', v: 0.22 },
      { i: 'pluck', p: '4.2.0.2.4...3...|2.0.6.0.2...1...', v: 0.05, o: 3, L: 1 },
      { i: 'choir', p: '0.......2.......', v: 0.03, len: 8, rel: 1, chord: [0, 2], o: 1, L: 2 },
      { i: 'bell', p: '0...............|................', v: 0.06, o: 1, L: 3 },
      { i: 'hat', p: '....o.......o...', v: 0.03, L: 4 },
    ] },
    // Pestdorf: d-phrygisch, Drehleier als Bordun, Pestklapper, dumpfe Trommel, ein Kinderreim, der immer schiefer klingt
    blight: { bpm: 92, div: 4, root: 73.42, scale: 'phrygian', prog: [0, 1, 0, 4], parts: [
      { i: 'bow', p: '0...0...1...0...', v: 0.05, len: 4, rel: 1, o: 1 },
      { i: 'hat', p: 'x.o.x.o.x.o.xoo.', v: 0.04 },
      { i: 'tom', p: 'x.......x..x....', v: 0.25, L: 1 },
      { i: 'pluck', p: '0.1.2.1.0...4...|3.2.1.0.1...0...', v: 0.05, o: 2, L: 2 },
      { i: 'trem', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 1], o: 1, L: 3 },
      { i: 'kick', p: 'x...............', v: 0.3, L: 4 },
    ] },
    /* ---- Zerbrochene Reiche (v0.7.5) ---- */
    // Wrackküste: e-dorisch im wiegenden Sechsachtel, Brandung als Fläche, Ruderschlag-Trommel, Nebelhorn,
    // ein Shanty in Moll, der mit jeder Welle eine Stimme mehr bekommt
    shore: { bpm: 74, div: 3, root: 82.41, scale: 'dorian', prog: [0, 6, 3, 4], parts: [
      { i: 'surf', p: 'x...........|......x.....', v: 0.2 },
      { i: 'taiko', p: 'x.....x.....', v: 0.42 },
      { i: 'horn', p: '0...........|............', v: 0.05, len: 12, rel: 1, o: -1, L: 1 },
      { i: 'bow', p: '0..2..4..3..|2..1..0.....|4..5..4..2..|1..0..1.....', v: 0.05, len: 2, o: 1, L: 2 },
      { i: 'choir', p: '0...........', v: 0.03, len: 12, rel: 1, chord: [0, 2, 4], L: 3 },
      { i: 'pluck', p: '0.2..2.4..2.', v: 0.04, rel: 1, o: 2, L: 4 },
    ] },
    // Feld der Gefallenen: f-Moll, Marschtrommel, verstimmte Fanfare, Soldatenchor, Kriegshorn – jede Welle ein Trommler mehr
    field: { bpm: 88, div: 4, root: 87.31, scale: 'minor', prog: [0, 5, 6, 4], parts: [
      { i: 'snare', p: 'x..ox..ox.x.x...', v: 0.16 },
      { i: 'kick', p: 'x.......x.......', v: 0.4 },
      { i: 'horn', p: '4...4.4.7.......|6...4...3.......', v: 0.045, len: 2, o: 1, L: 1 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 2, 4], L: 2 },
      { i: 'snare', p: '..o...o...o.o.o.', v: 0.11, L: 3 },
      { i: 'taiko', p: 'x...........x...', v: 0.45, L: 4 },
      { i: 'tom', p: '....o.......o.o.', v: 0.2, L: 4 },
    ] },
    /* ---- Zerbrochene Reiche (v0.7.7) ---- */
    // Frostpass: d-Moll, Alphornbordun, Kehlgesang, klirrendes Glockenspiel, Windheulen; ab der dritten Welle eine Kriegstrommel
    pass: { bpm: 68, div: 4, root: 73.42, scale: 'minor', prog: [0, 3, 5, 4], parts: [
      { i: 'surf', p: 'x...............|.......x........', v: 0.12 },
      { i: 'horn', p: '0...............', v: 0.05, len: 16, rel: 1, o: -1 },
      { i: 'choir', p: '0...............', v: 0.028, len: 16, rel: 1, chord: [0, 4], o: -1, L: 1 },
      { i: 'bell', p: '4...2.......7...|....4...2...0...', v: 0.035, o: 2, L: 1 },
      { i: 'taiko', p: 'x.......x.....x.', v: 0.4, L: 2 },
      { i: 'flute', p: '0...2.3.4.......|3...2.0.1...0...', v: 0.035, len: 2, o: 1, L: 3 },
      { i: 'tom', p: '....o.......o.o.', v: 0.18, L: 4 },
    ] },
    // Knochenwüste: cis-phrygisch, Rahmentrommel, Rohrflöte, Klagegesang, Wind
    desert: { bpm: 84, div: 4, root: 69.3, scale: 'phrygian', prog: [0, 1, 0, 6], parts: [
      { i: 'tom', p: 'x..o..x.o.x..o..', v: 0.2 },
      { i: 'surf', p: 'x...............|................', v: 0.09 },
      { i: 'sub', p: '0...............', v: 0.06, len: 16, rel: 1, o: -1 },
      { i: 'flute', p: '0.1.2...1.0.....|4...3.2.1...0...', v: 0.04, len: 2, o: 1, L: 1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4], L: 2 },
      { i: 'taiko', p: 'x.......x...x...', v: 0.38, L: 3 },
      { i: 'pluck', p: '0..1..0.2..1..0.', v: 0.035, rel: 1, o: 2, L: 4 },
    ] },
    /* ---- Zerbrochene Reiche (v0.7.8) ---- */
    // Drachenhort: e-harmonisch Moll, tiefe Blechbläser, Paukenwirbel; der Atem-Bordun (der schlafende Drache) schwillt je Welle an
    lair: { bpm: 72, div: 4, root: 82.41, scale: 'harmonic', prog: [0, 5, 3, 4], parts: [
      { i: 'sub', p: '0...............', v: 0.05, len: 16, rel: 1, o: -1 },
      { i: 'horn', p: '0.......2...1...|0.......4...3...', v: 0.045, len: 4, o: -1 },
      { i: 'tom', p: 'x...........oooo', v: 0.16 },
      { i: 'sub', p: '0...............', v: 0.05, len: 16, rel: 1, o: -1, L: 1 },
      { i: 'bell', p: '4.......7.......|....6.......4...', v: 0.03, o: 2, L: 2 },
      { i: 'choir', p: '0...............', v: 0.028, len: 16, rel: 1, chord: [0, 2, 4], o: -1, L: 3 },
      { i: 'taiko', p: 'x.......x...x.x.', v: 0.4, L: 3 },
      { i: 'organ', p: '0...2...4...2...', v: 0.025, len: 4, rel: 1, L: 4 },
    ] },
    // Sternenturm: g-lokrisch, Glasharmonika, Orgelarpeggien, ein verzerrter Chor; Uhrenticken als Takt
    spire: { bpm: 76, div: 4, root: 98, scale: 'locrian', prog: [0, 1, 4, 3], parts: [
      { i: 'hat', p: 'o...o...o...o...', v: 0.03 },
      { i: 'bell', p: '0.......4.......|2.......6.......', v: 0.035, len: 8, rel: 1, o: 1 },
      { i: 'organ', p: '0.2.4.2.0.2.4.6.', v: 0.022, len: 1, o: 0, L: 1 },
      { i: 'pad', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2], o: -1, L: 2 },
      { i: 'choir', p: '0...............', v: 0.026, len: 16, rel: 1, chord: [0, 1, 4], L: 3 },
      { i: 'pluck', p: '4..2..0...4..6..', v: 0.03, rel: 1, o: 2, L: 3 },
      { i: 'tom', p: 'x.......o.......', v: 0.16, L: 4 },
    ] },
    // Höllengemäuer: b-harmonisch Moll, treibende Doppelpauke, Tritonus im Bass, Chor
    hell: { bpm: 120, div: 4, root: 116.54, scale: 'harmonic', prog: [0, 5, 3, 4], parts: [
      { i: 'kick', p: 'x.x.....x.x.x...', v: 0.45 },
      { i: 'bass', p: '0..0..6.0..0.76.', v: 0.11, len: 2, rel: 1, semi: 1, o: -1 },
      { i: 'snare', p: '....x.......x...', v: 0.22, L: 1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4], L: 1 },
      { i: 'organ', p: '4...5...7.......|6...5...4...2...|3...4...5...6...|7.......6.......', v: 0.035, len: 4, o: 1, L: 2 },
      { i: 'hat', p: '.o.o.o.o.o.o.o.o', v: 0.035, L: 3 },
      { i: 'bell', p: '0...............|................', v: 0.06, o: 1, L: 4 },
    ] },

    /* ---- Bosse: schneller, härter, mit Leitmelodie; jede Phase legt nach
       (L 1 = zweite Phase, L 2 = dritte, entfesselte Phase im Albtraum) ---- */
    // Blutgötze: Steinhammer, phrygische Orgel, Chor
    'boss.ruins': { boss: 1, bpm: 132, div: 4, root: 73.42, scale: 'phrygian', prog: [0, 1, 0, 6], parts: [
      { i: 'taiko', p: 'x...............', v: 0.7 },
      { i: 'kick', p: '...x..x...x.x...', v: 0.42 },
      { i: 'snare', p: '....x.......x...', v: 0.26 },
      { i: 'bass', p: '0.00.0.00.0.0.10', v: 0.11, rel: 1 },
      { i: 'organ', p: '7...8...a...8...|7.......6.......|7...8...a...b...|c...b...a...8...', v: 0.04, len: 3, o: 1 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.04, L: 1 },
      { i: 'bell', p: '0...............', v: 0.06, o: 2, L: 1 },
      { i: 'kick', p: '..x...x...x...x.', v: 0.3, L: 1 },
    ] },
    // Spinnenkönigin: triolisch, huschende Zupfnoten wie Spinnenbeine, Tremolo-Streicher
    'boss.forest': { boss: 1, bpm: 140, div: 3, root: 110, scale: 'harmonic', prog: [0, 5, 3, 4], parts: [
      { i: 'kick', p: 'x..x..x..x..', v: 0.42 },
      { i: 'snare', p: '...x.....x..', v: 0.2 },
      { i: 'bass', p: '0..0..0..0.4', v: 0.11, len: 2, rel: 1, o: -1 },
      { i: 'pluck', p: '742474274247|742474296424', v: 0.045, rel: 1, o: 1 },
      { i: 'trem', p: '222222222222', v: 0.022, rel: 1, o: 1, L: 1 },
      { i: 'organ', p: '4.....3..2..|1.....0.....|4.....5..6..|7.....6.....', v: 0.035, len: 4, o: 1, L: 1 },
      { i: 'hat', p: 'o.oo.oo.oo.o', v: 0.04, L: 1 },
      { i: 'taiko', p: 'x.....x.....', v: 0.4, L: 1 },
      { i: 'bell', p: '0...........|............', v: 0.05, o: 2, L: 1 },
    ] },
    // Moorhydra: die Melodie als Kanon in drei Lagen – drei Köpfe; schwerer Subbass
    'boss.swamp': { boss: 1, bpm: 120, div: 4, root: 82.41, scale: 'minor', prog: [0, 5, 3, 4], parts: [
      { i: 'kick', p: 'x.....x...x.....', v: 0.5 },
      { i: 'snare', p: '....x.......x...', v: 0.24 },
      { i: 'sub', p: '0.....0.0.....0.', v: 0.15, len: 3, rel: 1 },
      { i: 'organ', p: '7...9...b...a...|9...8...7...6...', v: 0.035, len: 4, o: 1 },
      { i: 'bow', p: '7...9...b...a...|9...8...7...6...', v: 0.04, len: 4, sh: 8 },
      { i: 'flute', p: '7...9...b...a...|9...8...7...6...', v: 0.045, len: 4, o: 1, sh: 16, L: 1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4], L: 1 },
      { i: 'hat', p: '..o...o...o...o.', v: 0.04, L: 1 },
      { i: 'taiko', p: 'x.......x.......', v: 0.5, L: 1 },
    ] },
    // Vharog: Kriegsmarsch seiner Ork-Anbeter, Amboss, galoppierendes Ansturm-Riff
    'boss.cave': { boss: 1, bpm: 150, div: 4, root: 69.3, scale: 'phrygian', prog: [0, 1, 0, 6], parts: [
      { i: 'kick', p: 'x...x...x...x...', v: 0.48 },
      { i: 'snare', p: '....x..o....x.oo', v: 0.24 },
      { i: 'grit', p: '0.00.00.00.01.1.', v: 0.055, rel: 1 },
      { i: 'anvil', p: '........x.......', v: 0.05 },
      { i: 'organ', p: '0...0...1...0...|3.....1.0.......|0...0...1...3...|4.....3.1.......', v: 0.04, len: 2, o: 1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.04, L: 1 },
      { i: 'anvil', p: '..x...x...x...x.', v: 0.03, L: 1 },
    ] },
    // Azhul: Orgel, Glocke und Grabchor, die Spieluhr rast;
    // erwacht läutet die tiefe Totenglocke dagegen, entfesselt wird daraus Sturmläuten über Grabtrommeln
    'boss.graveyard': { boss: 1, bpm: 138, div: 4, root: 61.74, scale: 'harmonic', prog: [0, 5, 3, 4], parts: [
      { i: 'kick', p: 'x.....x.x.......', v: 0.46 },
      { i: 'snare', p: '....x.......x..o', v: 0.22 },
      { i: 'organ', p: '0...4...3...2...|0...4...5...4...', v: 0.045, len: 3, o: 1, rel: 1 },
      { i: 'bell', p: '0...............', v: 0.06, o: 1 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.04, L: 1 },
      { i: 'bell', p: '........0.......|........4.......', v: 0.055, rel: 1, L: 1 },
      { i: 'pluck', p: '4.4.2.2.4.4.6.4.', v: 0.04, o: 3, L: 2 },
      { i: 'bell', p: '0...4...0...4...', v: 0.028, o: 2, rel: 1, L: 2 },
      { i: 'taiko', p: 'x.......x...x...', v: 0.45, L: 2 },
    ] },
    // Rattenkönig: hastige Klapper, kratzende Drehleier, Tremolo wie Gewimmel;
    // erwacht schlagen Pestklapper und Leichenkarren-Trommel, entfesselt rattert die Klapper wie ein Schwarm,
    // die Drehleier kreischt eine Oktave höher und der Kinderreim mit
    'boss.blight': { boss: 1, bpm: 150, div: 4, root: 73.42, scale: 'phrygian', prog: [0, 1, 0, 4], parts: [
      { i: 'kick', p: 'x...x...x...x...', v: 0.46 },
      { i: 'hat', p: 'xoxoxoxoxoxoxoxo', v: 0.035 },
      { i: 'grit', p: '0.00.00.10.01.0.', v: 0.05, rel: 1 },
      { i: 'bow', p: '0...1...0...4...|3...1...0.......', v: 0.045, len: 2, o: 1, rel: 1 },
      { i: 'snare', p: '....x.......x.x.', v: 0.22, L: 1 },
      { i: 'trem', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 1, 4], o: 1, L: 1 },
      { i: 'clap', p: 'x..x..x...x..x..', v: 0.11, L: 1 },
      { i: 'taiko', p: 'x.......x.......', v: 0.4, L: 1 },
      { i: 'tom', p: 'x..x..x.x..x..x.', v: 0.22, L: 2 },
      { i: 'clap', p: '..x.x..xx.x.x.xx', v: 0.08, L: 2 },
      { i: 'bow', p: '0...1...0...4...|3...1...0.......', v: 0.04, len: 2, o: 2, rel: 1, L: 2 },
      { i: 'pluck', p: '0.1.2.1.0...4...|3.2.1.0.1...0...', v: 0.045, o: 3, L: 2 },
    ] },
    // Draugmar: Ruderschlag im Sturm, der Shanty rast; Brandung in jeder Phase,
    // erwacht ruft das Nebelhorn, entfesselt bricht der Sturm los (Böen, Brecher, Donnertrommeln) und das Horn ruft in jedem Takt
    'boss.shore': { boss: 1, bpm: 144, div: 3, root: 82.41, scale: 'dorian', prog: [0, 6, 3, 4], parts: [
      { i: 'taiko', p: 'x.....x..x..', v: 0.6 },
      { i: 'kick', p: '...x.....x..', v: 0.38 },
      { i: 'snare', p: '......x.....', v: 0.22 },
      { i: 'bass', p: '0..0..0..4..', v: 0.11, len: 2, rel: 1, o: -1 },
      { i: 'bow', p: '4..5..7..5..|4..2..0.....|4..5..7..9..|7..5..4.....', v: 0.045, len: 2, o: 1 },
      { i: 'surf', p: 'x...........|............', v: 0.16 },
      { i: 'fog', p: '0.....0.....|............', v: 0.06, len: 5, rel: 1, L: 1 },
      { i: 'trem', p: '000000000000', v: 0.02, rel: 1, o: 1, L: 1 },
      { i: 'hat', p: 'o.oo.oo.oo.o', v: 0.035, L: 1 },
      { i: 'gust', p: 'x...........|......x.....', v: 0.2, L: 2 },
      { i: 'surf', p: '............|x...........', v: 0.18, L: 2 },
      { i: 'fog', p: '............|0.....0.....', v: 0.06, len: 5, rel: 1, L: 2 },
      { i: 'taiko', p: '...x.....x.x', v: 0.42, L: 2 },
      { i: 'tom', p: '.........ooo', v: 0.22, L: 2 },
    ] },
    // Ulgroth (Feld der Gefallenen; noch Valdreks Thema): galoppierende Pauken, Kriegschor, der Marsch wird zum Sturmangriff;
    // erwacht schmettert die Fanfare, entfesselt wirbeln die Trommler
    'boss.field': { boss: 1, bpm: 150, div: 4, root: 87.31, scale: 'minor', prog: [0, 5, 6, 4], parts: [
      { i: 'kick', p: 'x.xx.xx.x.xx.xx.', v: 0.42 },
      { i: 'snare', p: '....x.......x.oo', v: 0.24 },
      { i: 'bass', p: '0.00.00.0.00.40.', v: 0.1, rel: 1, o: -1 },
      { i: 'horn', p: '4...4.4.7...6...|4...3...2.......|4...4.4.7...9...|7...6...4.......', v: 0.045, len: 2, o: 1 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 2, 4], L: 1 },
      { i: 'taiko', p: 'x.......x.......', v: 0.5, L: 1 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.035, L: 1 },
      { i: 'brass', p: '0...0.0.4.......|................', v: 0.02, len: 2, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'snare', p: '..o.oooo..o.oooo', v: 0.12, L: 2 },
      { i: 'tom', p: 'x...x...x...x.xx', v: 0.22, L: 2 },
    ] },
    // Hrimgar: Kriegstrommeln im Schneesturm, Alphorn, Eisglocken; der Kehlgesang schwillt an;
    // erwacht schlägt eine zweite Kriegstrommel, entfesselt marschiert das ganze Heer, das Alphorn ruft höher
    'boss.pass': { boss: 1, bpm: 138, div: 4, root: 73.42, scale: 'minor', prog: [0, 3, 5, 4], parts: [
      { i: 'taiko', p: 'x.....x...x.....', v: 0.6 },
      { i: 'kick', p: '...x.......x..x.', v: 0.36 },
      { i: 'bass', p: '0..0..0.0..0.4..', v: 0.1, len: 2, rel: 1, o: -1 },
      { i: 'horn', p: '0...2...3...4...|3.......2.......|0...2...3...7...|6...4...3...2...', v: 0.045, len: 3, o: 0 },
      { i: 'bell', p: '7...4...7...9...', v: 0.035, o: 2 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 4], o: -1, L: 1 },
      { i: 'surf', p: 'x...............', v: 0.12, L: 1 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.03, L: 1 },
      { i: 'taiko', p: '..x.......x...xx', v: 0.42, L: 1 },
      { i: 'tom', p: '....xoxo....xoxx', v: 0.24, L: 2 },
      { i: 'kick', p: 'x.x.x.x.x.x.x.x.', v: 0.24, L: 2 },
      { i: 'horn', p: '7...........6...|4.......3.......', v: 0.04, len: 4, o: 1, L: 2 },
    ] },
    // Dünenschlund: dröhnende Rahmentrommeln, eine rasende Rohrflöte über phrygischem Bass, Klagechor;
    // erwacht setzt eine zweite Rahmentrommel ein, entfesselt wirbeln beide und die Flöte rast im Kanon
    'boss.desert': { boss: 1, bpm: 146, div: 4, root: 69.3, scale: 'phrygian', prog: [0, 1, 0, 6], parts: [
      { i: 'tom', p: 'x.ox.ox.x.ox.oxo', v: 0.24 },
      { i: 'kick', p: 'x.......x.......', v: 0.42 },
      { i: 'bass', p: '0.0.1.0.0.0.6.0.', v: 0.1, rel: 1, o: -1 },
      { i: 'flute', p: '0.1.2.1.0.1.4.3.|2.1.0...1.0.....', v: 0.04, len: 1, o: 1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4], L: 1 },
      { i: 'taiko', p: 'x.......x...x...', v: 0.5, L: 1 },
      { i: 'hat', p: 'oooooooooooooooo', v: 0.025, L: 1 },
      { i: 'frame', p: '..x..x.x..x..xx.', v: 0.24, L: 1 },
      { i: 'frame', p: 'xoxxoxoxxoxxoxox', v: 0.13, L: 2 },
      { i: 'flute', p: '0.1.2.1.0.1.4.3.|2.1.0...1.0.....', v: 0.03, len: 1, o: 2, sh: 8, L: 2 },
    ] },
    // Ignareth: Blechbläser über rollenden Pauken, ein brüllender Bass, der Chor wie Flammen;
    // erwacht schmettern Blechbläser-Akkorde, entfesselt reißt die Bläsermelodie nach oben aus
    'boss.lair': { boss: 1, bpm: 140, div: 4, root: 82.41, scale: 'harmonic', prog: [0, 5, 3, 4], parts: [
      { i: 'taiko', p: 'x.....x...x...x.', v: 0.58 },
      { i: 'kick', p: 'x.......x..x....', v: 0.36 },
      { i: 'bass', p: '0..0..0.0..0.6..', v: 0.1, len: 2, rel: 1, o: -1 },
      { i: 'horn', p: '0.......2...3...|4.......3...2...|0.......2...3...|6...4...3...2...', v: 0.05, len: 3, o: -1 },
      { i: 'choir', p: '0...............', v: 0.035, len: 16, rel: 1, chord: [0, 2, 4], o: -1, L: 1 },
      { i: 'tom', p: '....oooo....oooo', v: 0.2, L: 1 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.03, L: 1 },
      { i: 'brass', p: '0.....0.0.......', v: 0.02, len: 2, rel: 1, chord: [0, 2, 4], o: 1, L: 1 },
      { i: 'brass', p: '4...4.5.7.......|6...5...4...2...', v: 0.03, len: 2, o: 2, L: 2 },
      { i: 'taiko', p: '..x...x...x...x.', v: 0.4, L: 2 },
    ] },
    // Malakar: rasende Orgelarpeggien, Glasharmonika und ein Uhrwerk, das immer schneller tickt;
    // erwacht tickt die Uhr doppelt so schnell, entfesselt singt ein hoher Chor die Klage über Grabpauken
    'boss.spire': { boss: 1, bpm: 150, div: 4, root: 98, scale: 'locrian', prog: [0, 1, 4, 3], parts: [
      { i: 'kick', p: 'x.......x.......', v: 0.4 },
      { i: 'hat', p: 'o.o.o.o.o.o.o.o.', v: 0.04 },
      { i: 'organ', p: '0.2.4.6.4.2.0.2.', v: 0.03, len: 1 },
      { i: 'bass', p: '0...0...1...0...', v: 0.1, len: 2, rel: 1, o: -1 },
      { i: 'bell', p: '4.......2.......|6.......4.......', v: 0.035, len: 6, rel: 1, o: 2, L: 1 },
      { i: 'choir', p: '0...............', v: 0.032, len: 16, rel: 1, chord: [0, 1, 4], L: 1 },
      { i: 'snare', p: '....x.......x.x.', v: 0.12, L: 1 },
      { i: 'tick', p: 'xoxoxoxoxoxoxoxo', v: 0.05, L: 1 },
      { i: 'choir', p: '4.......3.......|1.......0.......', v: 0.022, len: 8, o: 1, L: 2 },
      { i: 'taiko', p: 'x.......x.....x.', v: 0.4, L: 2 },
    ] },
    // Baal: Doppelpauke, Tritonus-Riff, Orgel, Glocke und Chor; in der dritten Phase einen Halbton höher
    'boss.hell': { boss: 1, bpm: 160, div: 4, root: 116.54, scale: 'harmonic', prog: [0, 5, 3, 4], up: [0, 0, 1], parts: [
      { i: 'kick', p: 'x.x.x.x.x.x.x.x.', v: 0.38 },
      { i: 'snare', p: '....x.......x...', v: 0.28 },
      { i: 'bass', p: '0.00.6.0.0.00.76', v: 0.1, rel: 1, semi: 1, o: -1 },
      { i: 'organ', p: '0...1...2...4...|5.......4.......|0...1...2...6...|7...6...5...4...', v: 0.04, len: 3, o: 1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4], L: 1 },
      { i: 'bell', p: '0...............', v: 0.06, o: 1, L: 1 },
      { i: 'hat', p: 'oooooooooooooooo', v: 0.025, L: 1 },
      { i: 'taiko', p: 'x.......x.......', v: 0.55, L: 2 },
      { i: 'kick', p: '.x.x.x.x.x.x.x.x', v: 0.25, L: 2 },
    ] },

    /* ---- Storybilder ---- */
    // Tempo STORY_BPM, je Bild STORY_BARS Takte (js/config.js). Vorspiel nach der Barbarenwahl: a-phrygisch, getragen;
    // Schicht = Seite (musicState in js/game.js) – mit jeder Zeile schwillt es an:
    // Herzschlag und Grabchor → Tremolo und Totenglocke → kriechende Halbtöne → Nebelhörner → Bläser und Kriegstrommeln
    'story.intro': { bpm: STORY_BPM, div: 4, root: 110, scale: 'phrygian', prog: [0, 1, 0, 4], fade: 0.3, parts: [
      { i: 'taiko', p: 'x.o.....x.o.....', v: 0.45 },
      { i: 'sub', p: '0...............', v: 0.14, len: 16, rel: 1, o: -1 },
      { i: 'choir', p: '0...............', v: 0.03, len: 16, rel: 1, chord: [0, 2, 4] },
      { i: 'trem', p: '0000000000000000', v: 0.016, rel: 1, o: 1, L: 1 },
      { i: 'bell', p: '0...............|................', v: 0.06, o: 1, L: 1 },
      { i: 'bow', p: '0.......1.......|1.......2...1...|0.......1...0...|4.......3...1...', v: 0.05, len: 6, o: 1, L: 2 },
      { i: 'tom', p: '..........o.o.oo', v: 0.22, L: 2 },
      { i: 'fog', p: '0...............', v: 0.05, len: 12, rel: 1, o: -1, L: 3 },
      { i: 'taiko', p: '......x.......x.', v: 0.35, L: 3 },
      { i: 'brass', p: '0.....0.0.......', v: 0.025, len: 2, rel: 1, chord: [0, 2, 4], L: 4 },
      { i: 'choir', p: '0...............', v: 0.025, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 4 },
      { i: 'taiko', p: '....x.....x.x.xx', v: 0.4, L: 4 },
    ] },
    /* Enden: neun Takte, drei je Seite, Schicht = Seite; to = letzte Schicht, in der eine Stimme noch spielt. Grundton und Tongeschlecht wie
       im Abspann-Thema (CREDIT_SCALES), das danach einsetzt; der letzte Takt führt zum Grundton zurück */
    // Baal ist gefallen: a-Moll. Grabchor → schreitender Bass und Streicher zum Aufstieg → Nebelhörner über dem Herzschlag (der kommt
    // aus storySounds in js/game.js, darum schweigen dort die Trommeln)
    'story.normal': { bpm: STORY_BPM, div: 4, root: 110, scale: 'harmonic', prog: [0, 3, 0, 0, 5, 3, 5, 3, 4], fade: 0.3, parts: [
      { i: 'sub', p: '0...............', v: 0.13, len: 16, rel: 1, o: -1 },
      { i: 'choir', p: '0...............', v: 0.026, len: 16, rel: 1, chord: [0, 2, 4] },
      { i: 'bell', p: '0...............|................|................', v: 0.05, o: 1 },
      { i: 'bow', p: '....0.......4...|2...........4...|2.......0.......', v: 0.045, len: 7, rel: 1 },
      { i: 'taiko', p: 'x.......o.......', v: 0.4, L: 1, to: 1 },
      { i: 'tom', p: '....o.......o.o.', v: 0.2, L: 1, to: 1 },
      { i: 'bass', p: '0...4...7...4...', v: 0.07, len: 4, rel: 1, o: -1, L: 1, to: 1 },
      { i: 'bow', p: '0...2...4...7...|4...7...9...7...|9.......7...4...', v: 0.036, len: 4, rel: 1, o: 1, L: 1 },
      { i: 'fog', p: '0...............', v: 0.05, len: 12, rel: 1, o: -1, L: 2 },
      { i: 'trem', p: '0000000000000000', v: 0.013, rel: 1, o: 1, chord: [0, 4], L: 2 },
      { i: 'choir', p: '0...............', v: 0.022, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 2 },
    ] },
    // Der neue Blutgott: C-Dur, feierlich und schwer. Chor im leeren Saal → Pauken und Bläser zur Krönung → volles Blech, Glocken, Kriegstrommeln
    'story.throne': { bpm: STORY_BPM, div: 4, root: 130.8, scale: 'major', prog: [0, 5, 3, 0, 3, 4, 5, 3, 4], fade: 0.3, parts: [
      { i: 'sub', p: '0...............', v: 0.12, len: 16, rel: 1, o: -1 },
      { i: 'choir', p: '0...............', v: 0.024, len: 16, rel: 1, chord: [0, 2, 4] },
      { i: 'bell', p: '0...............|................|................', v: 0.05, o: 1, to: 1 },
      { i: 'horn', p: '........4.......|........2.......|....0...2...4...', v: 0.04, len: 6, rel: 1 },
      { i: 'taiko', p: 'x.....o.x...o.oo', v: 0.42, L: 1 },
      { i: 'brass', p: '0.......0...0...', v: 0.02, len: 3, rel: 1, chord: [0, 2, 4], L: 1 },
      { i: 'horn', p: '0.......4.......', v: 0.045, len: 8, rel: 1, o: -1, L: 1 },
      { i: 'brass', p: '0...2...4.......|7.......4...2...|4...4.4.7.......', v: 0.03, len: 4, rel: 1, o: 1, L: 2 },
      { i: 'choir', p: '0...............', v: 0.024, len: 16, rel: 1, chord: [0, 2, 4], o: 1, L: 2 },
      { i: 'bell', p: '0.......4.......', v: 0.045, rel: 1, o: 1, L: 2 },
      { i: 'taiko', p: '..x...x.....x.x.', v: 0.34, L: 2 },
    ] },
    // Die erste Morgenröte: D-Dur. Gespannte Quinten → nach dem Hieb nur Streicher und einzelne Glocken → Flöte, Harfe und Chor zum Sonnenaufgang
    'story.shatter': { bpm: STORY_BPM, div: 4, root: 146.8, scale: 'major', prog: [0, 1, 0, 5, 3, 0, 0, 3, 4], fade: 0.3, parts: [
      { i: 'pad', p: '0...............', v: 0.04, len: 16, rel: 1, chord: [0, 4] },
      { i: 'sub', p: '0...............', v: 0.12, len: 16, o: -1, to: 0 },
      { i: 'trem', p: '0000000000000000', v: 0.012, o: 1, to: 0 },
      { i: 'taiko', p: 'x.o.....x.o.....', v: 0.4, to: 0 },
      { i: 'bow', p: '0...............', v: 0.03, len: 15, rel: 1, o: 1, L: 1 },
      { i: 'bell', p: '0.......4.......|....2...........|........7.......', v: 0.035, rel: 1, o: 1, L: 1 },
      { i: 'bow', p: '........2.......|........4.......|........2.......', v: 0.026, len: 8, rel: 1, o: 1, L: 1 },
      { i: 'sub', p: '0...............', v: 0.12, len: 16, rel: 1, o: -1, L: 2 },
      { i: 'pluck', p: '0.2.4.7.9.7.4.2.', v: 0.05, rel: 1, L: 2 },
      { i: 'flute', p: '0...2...4.......|7.......4...2...|4.......2...4...', v: 0.055, len: 6, rel: 1, o: 1, L: 2 },
      { i: 'choir', p: '0...............', v: 0.026, len: 16, rel: 1, chord: [0, 2, 4], L: 2 },
      { i: 'horn', p: '0.......4.......', v: 0.035, len: 8, rel: 1, L: 2 },
    ] },
  };
  for (const id in TRACKS) {
    const T = TRACKS[id], spb = T.div * 4;
    T.scale = MODES[T.scale];
    for (const P of T.parts) {
      P.p = P.p.replace(/[|\s]/g, '');
      if (P.p.length % spb) console.warn('[sfx] ' + id + '/' + P.i + ': Muster passt nicht in den Takt');
    }
  }

  // Frequenz einer Tonleiterstufe (auch negativ / über die Oktave hinaus)
  function pitch(T, deg, oct, up) {
    const n = T.scale.length, o = Math.floor(deg / n), i = deg - o * n;
    return T.root * Math.pow(2, (T.scale[i] + 12 * (o + oct) + up) / 12);
  }

  /* Stufen der Reichsthemen (nicht der Bossthemen): Aschenacht (Hart) einen Halbton tiefer,
     Baals Traum (Albtraum) leicht verstimmt – jede zweite Stimme einen Viertelton höher, Aschentraum (Endloser
     Abstieg ab Kreis VIII) beides zugleich; tierTempo = Tempofaktor der Reichsthemen (Abstieg ab Kreis IV) */
  let tierMode = 0, tierTempo = 1;
  function playStep(T, st, d, layer, up0, sd) {
    const bar = Math.floor(st / (T.div * 4));
    const cr = T.prog ? T.prog[bar % T.prog.length] : 0;
    const tm = T.boss ? 0 : tierMode;
    for (let pi = 0; pi < T.parts.length; pi++) {
      const P = T.parts[pi];
      if ((P.L || 0) > layer || layer > P.to) continue;
      const up = up0 + (tm === 1 || tm === 3 ? -1 : 0) + ((tm === 2 || tm === 3) && pi % 2 ? 0.5 : 0);
      const s = st - (P.sh || 0);
      if (s < 0) continue;
      const c = P.p[s % P.p.length];
      if (c === '.') continue;
      const fn = INST[P.i];
      if (DRUMS.has(P.i)) { fn(d, 0, P.v * (c === 'o' ? 0.6 : 1)); continue; }
      const k = parseInt(c, 36), len = (P.len || 1) * sd, oct = P.o || 0, base = P.rel ? cr : 0;
      if (P.chord) { for (const x of P.chord) fn(d, pitch(T, base + k + x, oct, up), P.v, len); continue; }
      fn(d, P.semi ? pitch(T, base, oct, up) * Math.pow(2, k / 12) : pitch(T, base + k, oct, up), P.v, len);
    }
  }

  let mus = null;          // laufendes Thema: { id, T, gain, step, nextT }
  let muffled = 0;         // 0 = offen, 1 = gedämpft (Menüs), 2 = verstummt (Albdruck)

  // Themenwechsel: altes ausblenden, neues einblenden (Bosse setzen schneller ein, T.fade legt es fest)
  function setTrack(id) {
    const now = ac.currentTime, T = id ? TRACKS[id] : null;
    const fade = T ? T.fade || (T.boss ? 0.6 : 1.5) : 1.5;
    if (mus) {
      const old = mus.gain;
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(old.gain.value, now);
      old.gain.linearRampToValueAtTime(0, now + (id ? fade : 1.0));
      setTimeout(() => old.disconnect(), 4500);
    }
    mus = null;
    if (T) {
      const gn = ac.createGain();
      gn.gain.setValueAtTime(0, now);
      gn.gain.linearRampToValueAtTime(1, now + fade);
      gn.connect(trackLp);
      mus = { id, T, gain: gn, step: 0, nextT: now + 0.08 };
      if (id.startsWith('story.')) { creditStep = 0; creditT = 0.8; }      // folgt der Abspann, beginnt sein Thema von vorn, sobald dieses verklungen ist
    }
    tuneDrone(T);
  }

  // Abspann: langsame Moll-Arpeggien (normal), Dur in Gold (Thron), helle Quinten im Morgen (zerschlagen)
  const CREDIT_SCALES = {
    normal: [110, 130.8, 164.8, 196, 164.8, 130.8],
    throne: [130.8, 164.8, 196, 261.6, 196, 164.8],
    shatter: [146.8, 220, 293.7, 329.6, 293.7, 220],
  };
  const CREDIT_STEP = 0.55;
  function creditNote(kind, step, delay = 0) {
    const sc = CREDIT_SCALES[kind] || CREDIT_SCALES.normal;
    const f = sc[step % sc.length];
    tone({ type: 'triangle', f, dur: 1.4, vol: 0.09, a: 0.05, bus: musicBus, delay });
    tone({ type: 'sine', f: f * 2, dur: 1.0, vol: 0.04, a: 0.05, bus: musicBus, delay: delay + 0.02 });
    if (step % 6 === 0) {
      tone({ type: 'sawtooth', f: sc[0] / 2, dur: 3.2, vol: 0.06, lp: 500, a: 0.4, bus: musicBus, delay });
      drum(delay, 0.35);
    }
  }

  /* ---------------- Export (tools/music-export.html) ----------------
     Rendert ein Thema in voller Besetzung (höchste Schicht bzw. letzte Bossphase,
     Grundstimmung) per OfflineAudioContext als nahtlose Schleife. Dazu werden die
     Variablen der Klangerzeuger kurz auf den Offline-Kontext umgebogen, alle Noten
     synchron geplant und sofort zurückgesetzt – das laufende Spiel merkt davon nichts. */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => a / gcd(a, b) * b;

  function trackInfo(id) {
    if (id.startsWith('credits.')) {
      const kind = id.slice(8);
      if (!CREDIT_SCALES[kind]) return null;
      return { id, kind, T: null, layer: 0, up: 0, sd: CREDIT_STEP, loopSteps: 6, bpm: 60 / CREDIT_STEP };
    }
    const T = TRACKS[id];
    if (!T) return null;
    let layer = 0, n = T.div * 4 * (T.prog ? T.prog.length : 1);
    for (const P of T.parts) { layer = Math.max(layer, P.L || 0); n = lcm(n, P.p.length); }
    const bpm = T.bpm * (T.boss ? 1 + 0.06 * layer : 1);
    return { id, T, layer, up: T.up ? T.up[Math.min(layer, T.up.length - 1)] : 0, sd: 60 / bpm / T.div, loopSteps: n, bpm };
  }

  function renderTrack(id, opt = {}) {
    const I = trackInfo(id);
    if (!I) return Promise.reject(new Error('[sfx] unbekanntes Thema: ' + id));
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return Promise.reject(new Error('[sfx] OfflineAudioContext fehlt'));
    const sr = opt.sampleRate || 44100, minSec = opt.minSec || 45;
    const loopSec = I.loopSteps * I.sd;
    const loops = Math.max(1, Math.ceil(minSec / loopSec));
    const pre = Math.max(1, Math.ceil(6 / loopSec));       // Vorlauf: Nachhall am Anfang = Nachhall am Ende
    const bodySec = loops * loopSec, startSec = pre * loopSec;
    const off = new OAC(1, Math.ceil((startSec + bodySec) * sr) + 1, sr);

    const keep = { ac, noiseBuf, musicBus, tb, tierMode };
    try {
      ac = off;
      noiseBuf = makeNoise();
      musicBus = off.createGain(); musicBus.connect(off.destination);
      tb = musicBus; tierMode = 0;
      // Drohne wie im Spiel, aber Frequenzen auf ganze Schwingungen je Ausschnitt gerundet (keine Naht)
      const snap = (f) => Math.max(1, Math.round(f * bodySec)) / bodySec;
      const dr = startDrone(), r = droneRoot(I.T);
      dr.oscs.forEach((o, i) => { o.frequency.value = snap(r * DRONE[i][0]); });
      dr.lfo.frequency.value = snap(0.07);
      dr.lp.frequency.value = I.T && I.T.boss ? 260 : 170;
      dr.g.gain.value = I.T && I.T.boss ? 0.18 : 0.22;
      const steps = (pre + loops) * I.loopSteps;
      for (let st = 0; st < steps; st++) {
        if (I.T) playStep(I.T, st, st * I.sd, I.layer, I.up, I.sd);
        else creditNote(I.kind, st, st * I.sd);
      }
    } finally {
      ({ ac, noiseBuf, musicBus, tb, tierMode } = keep);
    }

    return off.startRendering().then((buf) => {
      const all = buf.getChannelData(0), s0 = Math.round(startSec * sr);
      const samples = all.slice(s0, s0 + Math.round(bodySec * sr));
      let peak = 0;
      for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
      const k = peak > 0 ? Math.pow(10, -1 / 20) / peak : 1;   // Spitze auf −1 dBFS
      for (let i = 0; i < samples.length; i++) samples[i] *= k;
      return { id, samples, sampleRate: sr, loopSec, loops, seconds: bodySec, bpm: I.bpm, layer: I.layer };
    });
  }

  /* ---------------- Export der Soundeffekte (tools/sfx-export.html) ----------------
     play() ruft einen Effekt auf (z. B. () => Sfx.hit()); er wird wie die Themen per
     OfflineAudioContext gerendert. Pegel wie im Spiel: Effekt-Bus × Grundpegel, Trommeln
     (drum) auf dem Musik-Bus; Lautstärke-Einstellungen und Stummschaltung zählen nicht.
     Stille am Ende wird abgeschnitten (bis auf 20 ms). */
  let exporting = false;
  function renderSfx(play, opt = {}) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return Promise.reject(new Error('[sfx] OfflineAudioContext fehlt'));
    const sr = opt.sampleRate || 44100, maxSec = opt.maxSec || 8;
    const off = new OAC(1, Math.ceil(maxSec * sr), sr);
    const keep = { ac, noiseBuf, sfxBus, musicBus };
    try {
      ac = off; exporting = true;
      noiseBuf = makeNoise();
      sfxBus = off.createGain(); sfxBus.gain.value = SFX_BASE * 0.7; sfxBus.connect(off.destination);
      musicBus = off.createGain(); musicBus.gain.value = MUSIC_BASE * 0.7; musicBus.connect(off.destination);
      play();
    } finally {
      ({ ac, noiseBuf, sfxBus, musicBus } = keep);
      exporting = false;
    }
    return off.startRendering().then((buf) => {
      const all = buf.getChannelData(0);
      let peak = 0, end = 0;
      for (let i = 0; i < all.length; i++) peak = Math.max(peak, Math.abs(all[i]));
      const thr = Math.max(peak * 1e-4, 1e-6);                 // −80 dB unter der Spitze
      for (let i = all.length - 1; i >= 0; i--) if (Math.abs(all[i]) > thr) { end = i + 1; break; }
      const samples = all.slice(0, Math.min(all.length, end + Math.round(0.02 * sr)));
      return { samples, sampleRate: sr, seconds: samples.length / sr, peak };
    });
  }

  /* ---------------- Stimme des Barbaren (Formant-Synthese) ----------------
     Sägezahn mit Unteroktave und Atemrauschen, angeraut per Amplituden-
     modulation (Knurren), durch drei Formantfilter (Vokal), übersteuert. */
  const VOWELS = { a: [760, 1150, 2500], o: [560, 880, 2450], u: [340, 820, 2300], e: [620, 1650, 2500] };
  const FORM_GAIN = [1, 0.55, 0.22], FORM_Q = [6, 8, 10];
  let throat = null;
  function throatCurve() {
    if (!throat) {
      throat = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) throat[i] = Math.tanh(2.6 * (i / 511.5 - 1)) / Math.tanh(2.6);
    }
    return throat;
  }

  const SHOUT_VOL = 0.6;   // Gesamtpegel der Barbaren-Schreie (Stimme und „H“-Hauch)
  // o: dur, vol, k (Stimmlage), pitch [[Anteil, Hz]…], vowels [[Anteil, Vokal]…],
  //    growl (Rauheit 0…1), vib (Hz Tiefe), breath, sub, a, hold, delay
  function voice(o) {
    if (!ac) return;
    const t0 = ac.currentTime + (o.delay || 0), dur = o.dur, end = t0 + dur;
    const k = o.k || 1, fk = 1 + (k - 1) * 0.5;      // tiefere Stimme: Formanten rutschen halb so weit mit
    const src = ac.createOscillator(), sub = ac.createOscillator();
    src.type = 'sawtooth'; sub.type = 'sawtooth';
    o.pitch.forEach(([q, f], i) => {
      const t = t0 + q * dur, v = f * k;
      if (i === 0) { src.frequency.setValueAtTime(v, t); sub.frequency.setValueAtTime(v / 2, t); }
      else { src.frequency.linearRampToValueAtTime(v, t); sub.frequency.linearRampToValueAtTime(v / 2, t); }
    });
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 6 + Math.random() * 1.5; lg.gain.value = (o.vib || 4) * k;
    lfo.connect(lg); lg.connect(src.frequency);
    const subG = ac.createGain(); subG.gain.value = o.sub != null ? o.sub : 0.35;
    const nz = ac.createBufferSource(); nz.buffer = noiseBuf; nz.loop = true;
    const nzG = ac.createGain(); nzG.gain.value = o.breath || 0.8;
    // Knurren: Lautstärke schwankt schnell (Taschenfalten)
    const depth = (o.growl || 0.3) / 2;
    const mix = ac.createGain(); mix.gain.value = 1 - depth;
    const gl = ac.createOscillator(), glG = ac.createGain();
    gl.type = 'triangle'; gl.frequency.value = 32 + Math.random() * 10; glG.gain.value = depth;
    gl.connect(glG); glG.connect(mix.gain);
    src.connect(mix); sub.connect(subG); subG.connect(mix); nz.connect(nzG); nzG.connect(mix);
    const out = ac.createGain(); out.gain.value = 4;
    for (let j = 0; j < 3; j++) {
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = FORM_Q[j];
      o.vowels.forEach(([q, v], i) => {
        const f = VOWELS[v][j] * fk, t = t0 + q * dur;
        if (i === 0) bp.frequency.setValueAtTime(f, t); else bp.frequency.linearRampToValueAtTime(f, t);
      });
      const fg = ac.createGain(); fg.gain.value = FORM_GAIN[j];
      mix.connect(bp); bp.connect(fg); fg.connect(out);
    }
    const sh = ac.createWaveShaper(); sh.curve = throatCurve();
    const env = ac.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(o.vol * SHOUT_VOL, t0 + (o.a || 0.04));
    env.gain.setValueAtTime(o.vol * SHOUT_VOL, t0 + dur * (o.hold || 0.6));
    env.gain.linearRampToValueAtTime(0, end);
    out.connect(sh); sh.connect(env); env.connect(sfxBus);
    for (const n of [src, sub, lfo, gl]) { n.start(t0); n.stop(end + 0.05); }
    nz.start(t0, Math.random() * 0.5); nz.stop(end + 0.05);
  }
  const spread = () => 0.94 + Math.random() * 0.12;   // jeder Schrei etwas anders

  return {
    init,
    // Ton läuft wirklich (der Browser hat ihn nach einer Eingabe freigegeben)
    running() { return !!ac && ac.state === 'running'; },
    available() { return !!ac; },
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
    // Musik je Schritt: m = { track, layer, muffle, tier, tempo, hush } oder null (nur Drohne)
    //   tier = Gesicht der Stufe (Reichsthemen je Stufe gestimmt, 0–3), tempo = Faktor auf das Tempo der Reichsthemen, hush = Albdruck: alles verstummt außer dem Herzschlag
    update(dt, m) {
      if (!ac) return;
      const id = m && TRACKS[m.track] ? m.track : null;
      if ((mus ? mus.id : null) !== id) setTrack(id);
      tierMode = m ? m.tier || 0 : 0; tierTempo = m ? m.tempo || 1 : 1;
      const now = ac.currentTime, mf = m ? (m.hush ? 2 : m.muffle ? 1 : 0) : 0;
      if (mf !== muffled) {
        muffled = mf;
        trackLp.frequency.setTargetAtTime(mf === 1 ? 650 : mf === 2 ? 300 : 16000, now, mf === 2 ? 0.08 : 0.12);
        muffleG.gain.setTargetAtTime(mf === 1 ? 0.55 : mf === 2 ? 0.08 : 1, now, mf === 2 ? 0.08 : 0.12);
      }
      if (!mus) return;
      const T = mus.T, layer = Math.max(0, m.layer || 0);
      const sd = 60 / (T.bpm * (T.boss ? 1 + 0.06 * layer : tierTempo)) / T.div;
      const up = T.up ? T.up[Math.min(layer, T.up.length - 1)] : 0;
      if (mus.nextT < now - 0.2) mus.nextT = now + 0.03;   // nach einem Hänger (Hintergrund-Tab) nichts nachholen
      tb = mus.gain;
      while (mus.nextT < now + 0.15) {
        playStep(T, mus.step, Math.max(0, mus.nextT - now), layer, up, sd);
        mus.nextT += sd; mus.step++;
      }
      tb = null;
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
    // Korvan: Riposte (heller Klingenklang), Ausfallstich (scharfes Zischen)
    riposte() {
      tone({ type: 'triangle', f: 1760, f2: 2200, dur: 0.22, vol: 0.12 });
      tone({ type: 'triangle', f: 2640, dur: 0.3, vol: 0.06, delay: 0.03 });
      noise({ ft: 'highpass', f: 5000, dur: 0.06, vol: 0.14 });
    },
    lunge() { noise({ ft: 'bandpass', f: 2600, f2: 5200, q: 1.4, dur: 0.14, vol: 0.22 }); },
    // Grakhul: der Schild birst unter der Axt, Erdriss grollt über den Boden
    shieldSplit() {
      noise({ ft: 'lowpass', f: 1800, f2: 200, dur: 0.35, vol: 0.4, delay: 0.02 });
      tone({ type: 'square', f: 210, f2: 60, dur: 0.16, vol: 0.08 });
    },
    rift() {
      noise({ ft: 'lowpass', f: 260, f2: 70, dur: 0.6, vol: 0.4 });
      tone({ f: 48, f2: 30, dur: 0.6, vol: 0.4, delay: 0.05 });
    },
    whirl() {
      noise({ ft: 'bandpass', f: 400, f2: 3200, q: 2, dur: 0.6, vol: 0.35 });
      tone({ type: 'sawtooth', f: 110, f2: 440, dur: 0.6, vol: 0.09, lp: 1500 });
    },
    // Vesh'kar: Knochenstab (hohles Sausen, dumpfer Schlag mit Knochenklappern), Fluchmal (Glockenton, je Mal höher),
    // Fluchbruch (bersten und Seufzen), Seelensog (heulender, nach innen fallender Strudel), Blutbann (tiefer Gong)
    staffSwing() { noise({ ft: 'bandpass', f: 520, f2: 1700, q: 1.6, dur: 0.22, vol: 0.26 }); },
    staffHit() {
      noise({ ft: 'lowpass', f: 1500, f2: 350, dur: 0.12, vol: 0.4 });
      tone({ f: 150, f2: 60, dur: 0.14, vol: 0.45 });
      tone({ type: 'triangle', f: 640, f2: 420, dur: 0.06, vol: 0.08 });
      tone({ type: 'triangle', f: 980, dur: 0.04, vol: 0.05, delay: 0.03 });
    },
    hexMark(n = 1) {
      tone({ type: 'triangle', f: 330 * (1 + 0.26 * n), dur: 0.35, vol: 0.08, vib: [7, 0.02] });
      tone({ f: 660 * (1 + 0.26 * n), dur: 0.25, vol: 0.04, delay: 0.02 });
    },
    hexBurst() {
      noise({ ft: 'bandpass', f: 1200, f2: 300, q: 1.2, dur: 0.35, vol: 0.38 });
      tone({ type: 'sawtooth', f: 520, f2: 90, dur: 0.4, vol: 0.12, lp: 1800 });
      tone({ f: 180, f2: 60, dur: 0.3, vol: 0.4 });
      tone({ type: 'triangle', f: 990, f2: 1480, dur: 0.5, vol: 0.06, delay: 0.05, vib: [9, 0.03] });
    },
    vortex() {
      noise({ ft: 'bandpass', f: 2600, f2: 300, q: 2.4, dur: 0.9, vol: 0.32 });
      tone({ type: 'sine', f: 520, f2: 180, dur: 0.85, vol: 0.12, vib: [6, 0.06] });
      tone({ type: 'sine', f: 784, f2: 262, dur: 0.8, vol: 0.06, delay: 0.06, vib: [5, 0.08] });
    },
    vortexHit() {
      noise({ ft: 'lowpass', f: 1200, f2: 300, dur: 0.12, vol: 0.32 });
      tone({ f: 140, f2: 55, dur: 0.14, vol: 0.4 });
      tone({ type: 'triangle', f: 700, f2: 350, dur: 0.12, vol: 0.06 });
    },
    ward() {
      tone({ f: 82, f2: 70, dur: 1.4, vol: 0.32 });
      tone({ type: 'triangle', f: 164, dur: 1.1, vol: 0.1, vib: [4, 0.01] });
      tone({ type: 'triangle', f: 247, dur: 0.9, vol: 0.06, delay: 0.04 });
      noise({ ft: 'bandpass', f: 600, f2: 200, q: 1, dur: 0.5, vol: 0.18 });
    },
    // Rhazka: Krallen (zwei helle, scharfe Schnitte, der zweite höher), Treffer (Reißen mit Metallklirren),
    // Reißwirbel (kreischender Bohrer), Raubvogelsturz (Greifvogelschrei), Aufspießen (nasser, tiefer Stoß),
    // Raserei (rauer Anstieg, je Stufe höher)
    clawSwing(k = 0) {
      noise({ ft: 'bandpass', f: 3200 + k * 900, f2: 6400 + k * 900, q: 2.2, dur: 0.09, vol: 0.2 });
      tone({ type: 'triangle', f: 2100 + k * 400, f2: 2900 + k * 400, dur: 0.06, vol: 0.035 });
    },
    clawHit(k = 0) {
      noise({ ft: 'bandpass', f: 1800, f2: 700, q: 1.2, dur: 0.1, vol: 0.34 });
      tone({ f: 190 - k * 20, f2: 80, dur: 0.09, vol: 0.32 });
      tone({ type: 'triangle', f: 2400, f2: 1900, dur: 0.05, vol: 0.05, delay: 0.01 });
    },
    drill() {
      noise({ ft: 'bandpass', f: 1400, f2: 4200, q: 3, dur: 0.6, vol: 0.32 });
      tone({ type: 'sawtooth', f: 220, f2: 660, dur: 0.6, vol: 0.08, lp: 2400, vib: [28, 0.06] });
      tone({ type: 'square', f: 1320, f2: 1760, dur: 0.5, vol: 0.02, vib: [32, 0.04] });
    },
    diveScreech() {
      tone({ type: 'sawtooth', f: 1900, f2: 1100, dur: 0.32, vol: 0.06, lp: 4200, vib: [22, 0.05] });
      tone({ type: 'triangle', f: 2600, f2: 1500, dur: 0.28, vol: 0.05, delay: 0.03 });
      noise({ ft: 'highpass', f: 3500, dur: 0.18, vol: 0.1 });
    },
    impale() {
      noise({ ft: 'lowpass', f: 900, f2: 200, dur: 0.22, vol: 0.45 });
      tone({ f: 110, f2: 40, dur: 0.25, vol: 0.5 });
      tone({ type: 'triangle', f: 1700, f2: 1200, dur: 0.12, vol: 0.06 });
    },
    rage(n = 1) {
      tone({ type: 'sawtooth', f: 160 + n * 30, f2: 320 + n * 50, dur: 0.18, vol: 0.07, lp: 1400 });
      noise({ ft: 'bandpass', f: 900, f2: 1800, q: 1.5, dur: 0.12, vol: 0.12 });
    },
    /* --- Kampfschreie des Barbaren (k = Stimmlage aus HEROES) --- */
    // Wirbel: langgezogenes „HRAAAH!“ – steigt an, bricht am Ende ab
    shoutWhirl(k = 1) {
      const f = 150 * spread();
      const vowels = pick([
        [[0, 'o'], [0.3, 'a'], [1, 'a']],
        [[0, 'e'], [0.25, 'a'], [1, 'o']],
        [[0, 'u'], [0.35, 'a'], [1, 'a']],
      ]);
      noise({ ft: 'bandpass', f: 1300, q: 0.8, dur: 0.08, vol: 0.14 * SHOUT_VOL });     // das „H“
      voice({ delay: 0.05, dur: 0.78, k, vol: 0.32, vowels, growl: 0.45, vib: 5,
        pitch: [[0, f * 0.82], [0.22, f * 1.18], [0.7, f * 1.05], [1, f * 0.7]] });
    },
    // Erdspalter: kurzes, aufsteigendes „HAAA!“ beim Absprung …
    shoutSmash(k = 1) {
      const f = 140 * spread();
      noise({ ft: 'bandpass', f: 1200, q: 0.8, dur: 0.06, vol: 0.12 * SHOUT_VOL });
      voice({ delay: 0.03, dur: 0.42, k, vol: 0.3, hold: 0.7, growl: 0.4,
        vowels: [[0, 'e'], [0.3, 'a'], [1, 'a']],
        pitch: [[0, f * 0.9], [0.5, f * 1.3], [1, f * 1.15]] });
    },
    // … und ein kehliges „HUH!“ beim Aufprall
    smashGrunt(k = 1) {
      const f = 105 * spread();
      voice({ dur: 0.2, k, vol: 0.34, a: 0.015, hold: 0.3, growl: 0.6, breath: 1.2, sub: 0.5,
        vowels: [[0, 'o'], [1, 'u']],
        pitch: [[0, f * 1.1], [1, f * 0.75]] });
    },
    // Erdspalter wieder bereit: tiefer, erdiger als der Wirbel – zwei Töne über einem Grollen
    // Meisterschaft: Aufstieg (kurzer Amboss mit Glocke), mit Narbe oder Startvorteil voller, Gezeichnet (Grad 100)
    rankUp(big) {
      noise({ ft: 'bandpass', f: 2400, f2: 1800, dur: 0.12, vol: 0.16 });
      tone({ f: 660, dur: 0.7, vol: 0.1, delay: 0.02 });
      tone({ f: 990, dur: 0.5, vol: 0.05, delay: 0.05 });
      if (big) { tone({ f: 1320, dur: 0.9, vol: 0.06, delay: 0.12 }); tone({ f: 440, dur: 1.1, vol: 0.08, delay: 0.12 }); }
    },
    marked() {
      noise({ ft: 'lowpass', f: 400, f2: 90, dur: 1.2, vol: 0.25 });
      tone({ f: 220, dur: 1.8, vol: 0.14 });
      tone({ f: 330, dur: 1.6, vol: 0.1, delay: 0.1 });
      tone({ f: 440, dur: 1.4, vol: 0.08, delay: 0.25 });
      tone({ f: 880, dur: 1.2, vol: 0.06, delay: 0.4 });
    },
    // Ruhmestat errungen: tiefer Gong, dann Amboss-Nachhall; je Rang ein heller Schlag mehr
    deed(rank = 'bronze') {
      const n = rank === 'gold' ? 3 : rank === 'silver' ? 2 : 1;
      noise({ ft: 'lowpass', f: 260, f2: 70, dur: 0.9, vol: 0.22 });
      tone({ type: 'sine', f: 73, dur: 2.4, vol: 0.24, a: 0.004 });
      tone({ type: 'sine', f: 73 * 2.4, dur: 1.6, vol: 0.09, a: 0.004 });
      tone({ type: 'triangle', f: 146, dur: 1.8, vol: 0.08, a: 0.01 });
      for (let i = 0; i < n; i++) {
        const d = 0.32 + i * 0.22;
        noise({ ft: 'bandpass', f: 2600, q: 6, dur: 0.06, vol: 0.12, delay: d });
        tone({ type: 'square', f: 1244, dur: 0.5, vol: 0.035, lp: 3200, delay: d });
        tone({ type: 'sine', f: 1244 * 1.5, dur: 0.7, vol: 0.03, delay: d + 0.01 });
      }
    },
    smashReady() {
      noise({ ft: 'lowpass', f: 320, f2: 120, dur: 0.4, vol: 0.2 });
      tone({ f: 330, dur: 0.8, vol: 0.12, delay: 0.03 });
      tone({ f: 495, dur: 0.6, vol: 0.06, delay: 0.08 });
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
        case 'soul':     // Banshee: Seelenlicht
          tone({ type: 'sine', f: 520, f2: 880, dur: 0.18, vol: 0.06 });
          noise({ ft: 'bandpass', f: 2600, q: 4, dur: 0.12, vol: 0.06 });
          break;
        case 'wail':     // Banshee: Klageschrei
          tone({ type: 'sawtooth', f: 980, f2: 620, dur: 0.55, vol: 0.05, lp: 2400 });
          tone({ type: 'sine', f: 1320, f2: 760, dur: 0.6, vol: 0.05 });
          noise({ ft: 'bandpass', f: 3000, q: 2, dur: 0.4, vol: 0.06 });
          break;
        case 'vial':     // Pestdoktor wirft eine Phiole
          tone({ type: 'triangle', f: 700, f2: 1100, dur: 0.06, vol: 0.06 });
          noise({ ft: 'bandpass', f: 1400, q: 3, dur: 0.1, vol: 0.08 });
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
    // Totenglocke (Krähenfriedhof): tiefer Schlag mit langem Nachhall
    toll() {
      tone({ type: 'sine', f: 98, dur: 2.2, vol: 0.22, a: 0.003 });
      tone({ type: 'sine', f: 98 * 2.76, dur: 1.2, vol: 0.08, a: 0.003 });
      tone({ type: 'triangle', f: 196, dur: 1.6, vol: 0.08, a: 0.003 });
      noise({ ft: 'bandpass', f: 1200, q: 3, dur: 0.08, vol: 0.1 });
    },
    howl() {
      tone({ type: 'sawtooth', f: 320, f2: 620, dur: 0.35, vol: 0.06, lp: 1400, a: 0.06 });
      tone({ type: 'triangle', f: 480, f2: 900, dur: 0.3, vol: 0.05, a: 0.05, delay: 0.04 });
    },
    // Moderhüne stampft: dumpfer Schlag mit Erdrollen
    stomp() {
      tone({ f: 60, f2: 28, dur: 0.5, vol: 0.6 });
      noise({ ft: 'lowpass', f: 380, f2: 90, dur: 0.7, vol: 0.4 });
    },
    // Kriegstrommler: dumpfer Schlag aufs Fell, der im Boden nachrollt
    wardrum() {
      tone({ f: 82, f2: 34, dur: 0.42, vol: 0.6 });
      tone({ type: 'triangle', f: 164, f2: 70, dur: 0.12, vol: 0.2 });
      noise({ ft: 'lowpass', f: 320, f2: 90, dur: 0.3, vol: 0.28 });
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
    // Aschenacht: Häufchen knistert anschwellend, Aschegänger steigt auf, Häufchen gelöscht, Blitzeinschlag
    ashCrackle() {
      for (let i = 0; i < 6; i++) noise({ ft: 'highpass', f: 2800 + i * 300, dur: 0.05, vol: 0.03 + i * 0.012, delay: i * 0.15 });
    },
    ashRise() {
      noise({ ft: 'bandpass', f: 500, f2: 1600, q: 0.8, dur: 0.45, vol: 0.22 });
      tone({ type: 'sawtooth', f: 70, f2: 140, dur: 0.4, vol: 0.06 });
    },
    ashOut() { noise({ ft: 'lowpass', f: 1400, f2: 300, dur: 0.25, vol: 0.18 }); },
    bolt() {
      noise({ ft: 'highpass', f: 1800, f2: 600, dur: 0.18, vol: 0.4 });
      noise({ ft: 'lowpass', f: 900, f2: 80, dur: 0.7, vol: 0.45, delay: 0.04 });
      tone({ f: 60, f2: 30, dur: 0.5, vol: 0.3 });
    },
    // Zangenschlag (Hart): zwei Klingen zischen von beiden Seiten zugleich
    // Sturmflut (Formation): kurzes Kriegshorn vor jedem Stoß
    surge() {
      drum(0, 0.45); drum(0.14, 0.35);
      tone({ type: 'sawtooth', f: 110, f2: 123.5, dur: 0.5, vol: 0.05, lp: 600, a: 0.06, delay: 0.05 });
    },
    // Champion-Hauptmann naht (js/captains.js): tiefes Kriegshorn in zwei Stößen über einem Trommelschlag
    captainHorn() {
      drum(0, 0.5);
      tone({ type: 'sawtooth', f: 73.4, f2: 82.4, dur: 0.55, vol: 0.07, lp: 520, a: 0.08 });
      tone({ type: 'sawtooth', f: 110, f2: 123.5, dur: 0.55, vol: 0.04, lp: 700, a: 0.08 });
      tone({ type: 'sawtooth', f: 82.4, f2: 82.4, dur: 1.0, vol: 0.08, lp: 560, a: 0.1, delay: 0.6 });
      tone({ type: 'sawtooth', f: 123.5, f2: 123.5, dur: 1.0, vol: 0.045, lp: 760, a: 0.1, delay: 0.6 });
      drum(0.6, 0.4);
    },
    pincer() {
      noise({ ft: 'highpass', f: 2600, f2: 5200, dur: 0.22, vol: 0.12 });
      noise({ ft: 'bandpass', f: 900, f2: 2400, q: 1.4, dur: 0.18, vol: 0.1, delay: 0.03 });
      tone({ type: 'square', f: 220, f2: 330, dur: 0.12, vol: 0.03 });
    },
    // Schwanzfeger: tiefes Fauchen über den Boden
    sweep() { noise({ ft: 'bandpass', f: 260, f2: 900, q: 0.8, dur: 0.3, vol: 0.32 }); },
    // Moortroll beginnt zu heilen: leises, feuchtes Gluckern
    regen() {
      tone({ f: 330, f2: 500, dur: 0.18, vol: 0.05 });
      tone({ f: 420, f2: 640, dur: 0.18, vol: 0.04, delay: 0.12 });
    },
    // Zwischenfall (js/incidents.js): tiefer Gong für Gefahren, helle Glocke für Goldgeist und Altar
    incident(danger) {
      if (danger) {
        tone({ f: 82, f2: 60, dur: 1.4, vol: 0.3 });
        tone({ type: 'triangle', f: 164, f2: 120, dur: 0.9, vol: 0.08 });
        noise({ ft: 'lowpass', f: 300, f2: 120, dur: 0.6, vol: 0.12 });
      } else {
        tone({ type: 'triangle', f: 1046, dur: 0.9, vol: 0.07 });
        tone({ type: 'triangle', f: 1568, dur: 0.7, vol: 0.05, delay: 0.12 });
      }
    },
    // Erdbeben: Grollen als Vorwarnung, dann der Stoß
    rumble(dur = 1) {
      noise({ ft: 'lowpass', f: 160, f2: 90, dur, vol: 0.22 });
      tone({ f: 45, f2: 38, dur, vol: 0.12 });
    },
    quake() {
      tone({ f: 55, f2: 32, dur: 0.9, vol: 0.5 });
      noise({ ft: 'lowpass', f: 400, f2: 80, dur: 0.8, vol: 0.35 });
    },
    // Stachelhaut (Champion-Affix): der Hieb sticht zurück – kurzes, spitzes Knistern
    thorn() {
      noise({ ft: 'highpass', f: 3000, f2: 1800, dur: 0.07, vol: 0.12 });
      tone({ type: 'square', f: 1300, f2: 900, dur: 0.05, vol: 0.03 });
    },
    // Champion-Affix kündigt seine Fähigkeit an: anschwellender Ton in der Lage des Affixes, darüber ein heller Glockenschlag
    affixCast(id) {
      const f = { vampiric: 196, vengeful: 262, swift: 523, ironclad: 131, summoner: 175, blazing: 294, shrouded: 110, commanding: 147, thorned: 440,
        frostbound: 587, stormcharged: 392, soulbound: 165 }[id] || 220;
      tone({ type: 'sawtooth', f, f2: f * 1.5, dur: 0.32, vol: 0.05, lp: 1600, a: 0.08 });
      tone({ type: 'triangle', f: f * 2, f2: f * 3, dur: 0.28, vol: 0.05, a: 0.06, delay: 0.05 });
      tone({ type: 'triangle', f: f * 4, dur: 0.4, vol: 0.03, a: 0.003, delay: 0.12 });
    },
    // Ankündigung gebrochen (Tritt, Erdspalter): kurzes Bersten, absinkend
    affixBreak() {
      noise({ ft: 'bandpass', f: 2400, f2: 700, q: 1.2, dur: 0.22, vol: 0.2 });
      tone({ type: 'square', f: 660, f2: 180, dur: 0.2, vol: 0.05, lp: 1800 });
    },
    // Arena-Objekte (js/arena.js): Säule ächzt und kracht, Fass rollt, Treibsand schmatzt
    propCreak() {
      noise({ ft: 'lowpass', f: 700, f2: 220, dur: 0.3, vol: 0.2 });
      tone({ type: 'square', f: 95, f2: 70, dur: 0.22, vol: 0.05, lp: 500 });
    },
    propCrash() {
      noise({ ft: 'lowpass', f: 1200, f2: 60, dur: 1.0, vol: 0.5 });
      tone({ f: 70, f2: 32, dur: 0.7, vol: 0.45 });
      noise({ ft: 'highpass', f: 2400, f2: 900, dur: 0.25, vol: 0.12, delay: 0.05 });
    },
    kegRoll() {
      noise({ ft: 'lowpass', f: 420, f2: 260, dur: 0.6, vol: 0.18 });
      tone({ type: 'triangle', f: 80, f2: 95, dur: 0.5, vol: 0.06 });
    },
    squelch() {
      tone({ f: 190, f2: 55, dur: 0.2, vol: 0.14 });
      noise({ ft: 'lowpass', f: 800, f2: 180, dur: 0.22, vol: 0.16 });
    },
    /* --- Wrackküste und Feld der Gefallenen (v0.7.5) --- */
    // Kette klirrt: rasselnde Glieder
    chain() {
      for (let i = 0; i < 5; i++) {
        tone({ type: 'triangle', f: 1400 + i * 170, dur: 0.06, vol: 0.05, delay: i * 0.05 });
        noise({ ft: 'highpass', f: 3200, dur: 0.03, vol: 0.06, delay: i * 0.05 });
      }
    },
    // Würgegriff: dumpfer Griff, Knarzen
    grab() {
      tone({ f: 120, f2: 60, dur: 0.3, vol: 0.3 });
      noise({ ft: 'bandpass', f: 500, f2: 260, q: 1.2, dur: 0.35, vol: 0.2 });
    },
    // Lukendeckel fliegt: hölzernes Surren
    throwHatch() {
      noise({ ft: 'bandpass', f: 380, f2: 900, q: 1.5, dur: 0.4, vol: 0.2 });
      tone({ type: 'square', f: 140, f2: 180, dur: 0.3, vol: 0.04, lp: 600 });
    },
    // Pfeilregen: viele Sehnen, dann ein Zischen
    volley() {
      for (let i = 0; i < 6; i++) noise({ ft: 'highpass', f: 2400 + i * 260, dur: 0.06, vol: 0.06, delay: i * 0.04 });
      noise({ ft: 'bandpass', f: 1600, f2: 600, q: 0.8, dur: 0.5, vol: 0.12, delay: 0.2 });
    },
    // Katapult: Knarren des Wurfarms, Schlag gegen den Querbalken
    catapult() {
      noise({ ft: 'lowpass', f: 600, f2: 200, dur: 0.3, vol: 0.25 });
      tone({ f: 90, f2: 50, dur: 0.35, vol: 0.4, delay: 0.12 });
      noise({ ft: 'bandpass', f: 800, f2: 2600, q: 0.8, dur: 0.4, vol: 0.12, delay: 0.15 });
    },
    // Wasser spritzt
    splash() {
      noise({ ft: 'bandpass', f: 1800, f2: 600, q: 0.7, dur: 0.35, vol: 0.2 });
      noise({ ft: 'lowpass', f: 500, f2: 200, dur: 0.25, vol: 0.12 });
    },
    // Brecher rollt heran: anschwellendes Rauschen
    surf() {
      noise({ ft: 'lowpass', f: 300, f2: 1600, a: 0.6, dur: 1.4, vol: 0.32 });
      noise({ ft: 'highpass', f: 2200, f2: 1200, a: 0.5, dur: 1.1, vol: 0.08, delay: 0.3 });
    },
    // Kanone des Wracks
    cannon() {
      tone({ f: 72, f2: 28, dur: 0.7, vol: 0.55 });
      noise({ ft: 'lowpass', f: 2200, f2: 100, dur: 0.9, vol: 0.5 });
    },
    // Hufgetrappel
    hooves() {
      for (let i = 0; i < 4; i++) {
        tone({ f: 140 - i * 8, f2: 70, dur: 0.08, vol: 0.22, delay: i * 0.11 + (i % 2) * 0.03 });
        noise({ ft: 'lowpass', f: 900, dur: 0.05, vol: 0.12, delay: i * 0.11 + (i % 2) * 0.03 });
      }
    },
    /* --- Frostpass und Knochenwüste (v0.7.7) --- */
    // Frost-Stapel: helles Klirren
    frost() {
      tone({ type: 'triangle', f: 1800, f2: 2400, dur: 0.12, vol: 0.05 });
      noise({ ft: 'highpass', f: 4200, dur: 0.1, vol: 0.06 });
    },
    // eingefroren bzw. festgefroren: knirschendes Eis, das sich schließt
    freeze() {
      for (let i = 0; i < 4; i++) noise({ ft: 'bandpass', f: 2600 - i * 300, q: 3, dur: 0.06, vol: 0.08, delay: i * 0.05 });
      tone({ type: 'sine', f: 900, f2: 300, dur: 0.4, vol: 0.06 });
    },
    // Eis zerspringt
    iceBreak() {
      for (let i = 0; i < 6; i++) tone({ type: 'triangle', f: 2200 + i * 260 * (i % 2 ? 1 : -0.5), dur: 0.05, vol: 0.05, delay: i * 0.025 });
      noise({ ft: 'highpass', f: 2600, f2: 900, dur: 0.25, vol: 0.18 });
    },
    // Frostatem des Jarls: eisiges Fauchen
    frostBreath() {
      noise({ ft: 'bandpass', f: 1400, f2: 3200, q: 0.7, a: 0.15, dur: 1.0, vol: 0.22 });
      tone({ type: 'sine', f: 140, f2: 90, dur: 0.9, vol: 0.08 });
    },
    // Schneeball rollt los bzw. zerschellt
    snowRoll() { noise({ ft: 'lowpass', f: 380, f2: 600, a: 0.2, dur: 0.8, vol: 0.2 }); },
    snowBurst() {
      noise({ ft: 'lowpass', f: 1400, f2: 200, dur: 0.4, vol: 0.32 });
      tone({ f: 80, f2: 40, dur: 0.3, vol: 0.25 });
    },
    // Lawine: tiefes, anschwellendes Grollen
    avalanche() {
      noise({ ft: 'lowpass', f: 120, f2: 520, a: 1.0, dur: 1.8, vol: 0.45 });
      tone({ f: 42, f2: 30, a: 0.8, dur: 1.6, vol: 0.3 });
    },
    // Wind heult (Sandsturm, Schneesturm)
    windHowl() {
      noise({ ft: 'bandpass', f: 500, f2: 1100, q: 4, a: 0.6, dur: 1.6, vol: 0.18 });
      noise({ ft: 'bandpass', f: 900, f2: 600, q: 5, a: 0.4, dur: 1.4, vol: 0.1, delay: 0.3 });
    },
    // Harpyie: Flügelschlag, Kreischen
    wings() { for (let i = 0; i < 3; i++) noise({ ft: 'lowpass', f: 900, f2: 300, dur: 0.08, vol: 0.12, delay: i * 0.12 }); },
    screech() {
      tone({ type: 'sawtooth', f: 1400, f2: 2200, dur: 0.25, vol: 0.05, lp: 3200, vib: [28, 0.03] });
      noise({ ft: 'bandpass', f: 2600, q: 2, dur: 0.2, vol: 0.06 });
    },
    // Sonnenlegionär: Lichtfunkeln am Schild, Blendung
    glint() { for (let i = 0; i < 3; i++) tone({ type: 'sine', f: 2600 + i * 500, dur: 0.12, vol: 0.04, delay: i * 0.08 }); },
    glare() {
      tone({ type: 'sine', f: 3200, f2: 1200, dur: 0.5, vol: 0.06 });
      noise({ ft: 'highpass', f: 3000, dur: 0.3, vol: 0.06 });
    },
    // Staubteufel heult auf
    dustDevil() { noise({ ft: 'bandpass', f: 700, f2: 1400, q: 2, a: 0.2, dur: 0.8, vol: 0.18 }); },
    // Sandkriecher gräbt sich ein; Sand bricht auf (Dünenschlund, Sandfontäne)
    burrowSand() {
      noise({ ft: 'lowpass', f: 1200, f2: 300, dur: 0.4, vol: 0.22 });
      noise({ ft: 'highpass', f: 2400, dur: 0.15, vol: 0.05 });
    },
    sandBurst() {
      noise({ ft: 'lowpass', f: 1800, f2: 200, dur: 0.6, vol: 0.4 });
      tone({ f: 60, f2: 30, dur: 0.5, vol: 0.4 });
    },
    // Knochen klappern (Knochenkoloss zerfällt, setzt sich zusammen; Knochenhügel)
    bones() {
      for (let i = 0; i < 7; i++) tone({ type: 'square', f: 600 + (i * 137) % 500, dur: 0.03, vol: 0.04, lp: 2400, delay: i * 0.045 });
      noise({ ft: 'bandpass', f: 1600, q: 2, dur: 0.2, vol: 0.06 });
    },
    bonesKick() {
      for (let i = 0; i < 5; i++) noise({ ft: 'highpass', f: 2000 + i * 300, dur: 0.05, vol: 0.08, delay: i * 0.03 });
      tone({ type: 'square', f: 300, f2: 180, dur: 0.1, vol: 0.06, lp: 1200 });
    },
    /* --- Drachenhort und Sternenturm (v0.7.8) --- */
    // Münzen fliegen zum Drakling
    goldSteal() {
      for (let i = 0; i < 5; i++) tone({ type: 'triangle', f: 1600 - i * 140, dur: 0.05, vol: 0.05, delay: i * 0.04 });
      noise({ ft: 'highpass', f: 3600, dur: 0.12, vol: 0.04 });
    },
    // Hortgolem frisst Münzen
    coinMunch() {
      tone({ type: 'square', f: 420, f2: 260, dur: 0.08, vol: 0.05, lp: 1600 });
      tone({ type: 'triangle', f: 1400, dur: 0.05, vol: 0.04, delay: 0.05 });
    },
    // Schuppensegen: helles Schimmern
    scaleBless() { for (let i = 0; i < 3; i++) tone({ type: 'sine', f: 1200 + i * 300, dur: 0.18, vol: 0.035, delay: i * 0.06 }); },
    // Drachenruf des Schuppenritters
    dragonCall() {
      tone({ type: 'sawtooth', f: 180, f2: 120, a: 0.1, dur: 0.6, vol: 0.06, lp: 900 });
      noise({ ft: 'lowpass', f: 600, f2: 200, a: 0.2, dur: 0.6, vol: 0.12 });
    },
    // Drachenatem: tosendes Feuer
    wyrmBreath() {
      noise({ ft: 'lowpass', f: 900, f2: 2400, a: 0.1, dur: 1.2, vol: 0.32 });
      tone({ f: 70, f2: 50, dur: 1.0, vol: 0.18 });
    },
    // Ignareth holt Luft (Aufbäumen)
    wyrmInhale() { noise({ ft: 'bandpass', f: 400, f2: 1400, q: 1.2, a: 1.0, dur: 1.1, vol: 0.16 }); },
    // Brüllen (Drachenschatten, Abflug, Landung)
    wyrmRoar() {
      tone({ type: 'sawtooth', f: 110, f2: 60, a: 0.15, dur: 1.2, vol: 0.09, lp: 700, vib: [6, 0.08] });
      noise({ ft: 'lowpass', f: 500, f2: 150, a: 0.3, dur: 1.2, vol: 0.2 });
    },
    wyrmWings() { for (let i = 0; i < 2; i++) noise({ ft: 'lowpass', f: 500, f2: 160, dur: 0.25, vol: 0.28, delay: i * 0.32 }); },
    wyrmLand() {
      noise({ ft: 'lowpass', f: 900, f2: 120, dur: 0.8, vol: 0.5 });
      tone({ f: 50, f2: 26, dur: 0.7, vol: 0.5 });
    },
    // Drachenei bricht auf
    eggCrack() {
      for (let i = 0; i < 4; i++) noise({ ft: 'bandpass', f: 1800 + i * 300, q: 3, dur: 0.04, vol: 0.1, delay: i * 0.05 });
      tone({ type: 'square', f: 260, f2: 160, dur: 0.12, vol: 0.05, lp: 1200 });
    },
    // Leerenpirscher blinzelt; Malakar teleportiert
    blink() {
      tone({ type: 'sine', f: 300, f2: 1800, dur: 0.18, vol: 0.06 });
      noise({ ft: 'highpass', f: 3000, dur: 0.1, vol: 0.04, delay: 0.1 });
    },
    // Runenwächter: Rune lädt (je Rune höher), entlädt, wird entladen
    runeCharge(n = 1) { tone({ type: 'triangle', f: 520 * (1 + n * 0.25), dur: 0.16, vol: 0.05 }); },
    runeBurst() {
      tone({ type: 'sawtooth', f: 900, f2: 120, dur: 0.4, vol: 0.07, lp: 2400 });
      noise({ ft: 'lowpass', f: 1600, f2: 200, dur: 0.4, vol: 0.25 });
    },
    runeDefuse() { tone({ type: 'sine', f: 700, f2: 200, dur: 0.25, vol: 0.05 }); },
    // Schwerkraftkugel: tiefes Summen; Implosion
    gravWell() { tone({ type: 'sine', f: 90, f2: 60, a: 0.3, dur: 1.8, vol: 0.12, vib: [5, 0.1] }); },
    implode() {
      tone({ f: 200, f2: 40, dur: 0.35, vol: 0.3 });
      noise({ ft: 'lowpass', f: 2000, f2: 200, dur: 0.3, vol: 0.25 });
    },
    // Zeitbann und Zeitriss: verzogenes Uhrwerk, eine helle Glocke
    timeBan() {
      for (let i = 0; i < 4; i++) tone({ type: 'square', f: 1200, dur: 0.02, vol: 0.04, lp: 3000, delay: i * (0.12 + i * 0.05) });
      tone({ type: 'sine', f: 220, f2: 110, dur: 0.8, vol: 0.1 });
    },
    timeRift() {
      for (let i = 0; i < 3; i++) tone({ type: 'sine', f: [1320, 1760, 2640][i], dur: 1.2, vol: 0.04, delay: i * 0.1 });
      tone({ type: 'sine', f: 440, f2: 220, a: 0.2, dur: 1.4, vol: 0.06 });
    },
    // Runenspiegel: Glasklang; Glas zerspringt (auch Malakars Barriere)
    mirrorChime() { tone({ type: 'sine', f: 2400, dur: 0.3, vol: 0.04 }); tone({ type: 'sine', f: 3600, dur: 0.2, vol: 0.025 }); },
    glassBreak() {
      for (let i = 0; i < 8; i++) tone({ type: 'triangle', f: 2600 + ((i * 397) % 1600), dur: 0.06, vol: 0.04, delay: i * 0.02 });
      noise({ ft: 'highpass', f: 3000, f2: 1200, dur: 0.35, vol: 0.16 });
    },
    // Malakar: Arkankugel; Ballwechsel (Glasharmonika, je Wechsel höher); die Barriere schließt sich
    arcaneCast() { tone({ type: 'sine', f: 600, f2: 1200, dur: 0.22, vol: 0.06 }); noise({ ft: 'bandpass', f: 2400, q: 4, dur: 0.15, vol: 0.04 }); },
    rally(n = 1) {
      const f = 880 * Math.pow(2, Math.min(6, n) / 6);
      tone({ type: 'sine', f, dur: 0.5, vol: 0.06 });
      tone({ type: 'sine', f: f * 1.5, dur: 0.4, vol: 0.03 });
    },
    barrierUp() { for (let i = 0; i < 4; i++) tone({ type: 'sine', f: 600 + i * 220, dur: 0.2, vol: 0.035, delay: i * 0.05 }); },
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
    // Startbildschirm: die Glut flammt auf – anschwellendes Fauchen, tiefer Schlag, Funkenknistern
    ignite() {
      noise({ ft: 'bandpass', f: 300, f2: 2600, q: 0.8, a: 0.32, dur: 0.5, vol: 0.32 });
      noise({ ft: 'lowpass', f: 900, f2: 140, dur: 1.1, vol: 0.38, delay: 0.3 });
      tone({ f: 92, f2: 34, dur: 0.9, vol: 0.5, delay: 0.3 });
      tone({ type: 'sawtooth', f: 55, f2: 41, dur: 1.4, vol: 0.1, lp: 260, a: 0.04, delay: 0.3 });
      for (let i = 0; i < 6; i++) noise({ ft: 'highpass', f: 3500 + i * 500, dur: 0.02, vol: 0.09, delay: 0.38 + i * 0.07 + Math.random() * 0.05 });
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
    // Kreischen des ausgezehrten Dämons (Vharog): schrill fallend über heiserem Rauschen
    shriek() {
      tone({ type: 'sawtooth', f: 1500, f2: 620, dur: 0.75, vol: 0.07, lp: 3200, a: 0.03 });
      tone({ type: 'square', f: 1180, f2: 470, dur: 0.7, vol: 0.035, lp: 2600, a: 0.03, delay: 0.03 });
      tone({ type: 'sawtooth', f: 210, f2: 120, dur: 0.6, vol: 0.08, lp: 700, a: 0.04 });
      noise({ ft: 'bandpass', f: 2600, f2: 900, q: 1.4, dur: 0.8, vol: 0.22, a: 0.03 });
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
    // Hart: fernes Donnergrollen nach dem Wetterleuchten
    thunder(delay = 0) {
      noise({ ft: 'lowpass', f: 420, f2: 90, dur: 2.2, vol: 0.16, a: 0.12, delay });
      noise({ ft: 'lowpass', f: 260, f2: 70, dur: 1.4, vol: 0.1, a: 0.05, delay: delay + 0.35 });
      tone({ type: 'triangle', f: 46, f2: 34, dur: 1.8, vol: 0.06, a: 0.2, delay });
    },
    // Albtraum: dumpfer Herzschlag (lub-dub)
    // strong = letzter Schlag vor dem Albdruck (Baals Traum): lauter und doppelt
    heartbeat(strong = false) {
      const v = strong ? 1.6 : 1;
      tone({ f: 62, f2: 40, dur: 0.16, vol: 0.16 * v, lp: 220 });
      tone({ f: 54, f2: 36, dur: 0.2, vol: 0.12 * v, lp: 200, delay: 0.24 });
      if (strong) {
        tone({ f: 62, f2: 40, dur: 0.16, vol: 0.2, lp: 220, delay: 0.62 });
        tone({ f: 54, f2: 36, dur: 0.2, vol: 0.16, lp: 200, delay: 0.86 });
      }
    },
    // Pulshieb (Baals Traum): tiefer, dumpfer Schlag unter dem Treffer
    pulse() {
      tone({ f: 70, f2: 38, dur: 0.22, vol: 0.32, lp: 300 });
      noise({ ft: 'lowpass', f: 500, f2: 120, dur: 0.15, vol: 0.18 });
    },
    // Schattenbarbar tritt durchs Portal: anschwellendes Rauschen, darunter ein tiefer, fallender Ton
    shadow() {
      noise({ ft: 'bandpass', f: 300, f2: 1400, q: 0.9, dur: 0.7, vol: 0.18, a: 0.6 });
      tone({ type: 'sawtooth', f: 110, f2: 55, dur: 0.9, vol: 0.08, lp: 420, a: 0.3 });
      tone({ f: 58, f2: 44, dur: 0.5, vol: 0.22, lp: 200, delay: 0.62 });
    },
    // Schattenbarbar fällt: zerreißender Hall, dann Stille
    shadowFall() {
      noise({ ft: 'highpass', f: 1800, f2: 300, dur: 0.5, vol: 0.16 });
      tone({ type: 'sawtooth', f: 220, f2: 40, dur: 0.8, vol: 0.09, lp: 600 });
      tone({ f: 70, f2: 30, dur: 0.6, vol: 0.2, lp: 220, delay: 0.1 });
    },
    // verdorbene Gabe angenommen (Albtraumsegen): tiefer, schiefer Akkord, der in sich zusammenfällt
    curse() {
      for (const [f, k] of [[110, 0], [155.6, 0.02], [233, 0.04]]) tone({ type: 'sawtooth', f, f2: f * 0.7, dur: 0.9, vol: 0.06, lp: 900, a: 0.02, delay: k });
      noise({ ft: 'bandpass', f: 600, f2: 200, q: 2, dur: 0.6, vol: 0.12 });
    },
    // Knochenwürfel rollen
    dice() {
      [0, 0.06, 0.13, 0.17, 0.24].forEach((d) => noise({ ft: 'bandpass', f: 1800 + Math.random() * 1200, q: 6, dur: 0.03, vol: 0.25, delay: d }));
    },
    // Studio-Intro: heller Glockenping mit Nachhall (nur bei freigeschaltetem Ton, sonst klänge er verspätet nach)
    ping() {
      if (!ac || (ac.state !== 'running' && !exporting)) return;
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
    // Abspann-Thema (creditNote)
    creditsTheme(dt, kind) {
      if (!ac) return;
      creditT -= dt;
      if (creditT > 0) return;
      creditNote(kind, creditStep++);
      creditT = CREDIT_STEP;
    },

    /* ---- Export der Musik (tools/music-export.html) ---- */
    trackIds() { return Object.keys(TRACKS).concat(Object.keys(CREDIT_SCALES).map((k) => 'credits.' + k)); },
    trackInfo(id) {
      const I = trackInfo(id);
      return I && { id, bpm: I.bpm, layer: I.layer, loopSec: I.loopSteps * I.sd, boss: !!(I.T && I.T.boss) };
    },
    renderTrack,
    renderSfx,
  };
})();
