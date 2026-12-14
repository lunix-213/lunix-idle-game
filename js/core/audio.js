/* Procedural audio: every sound is synthesised with WebAudio, so the game needs no audio files and
   works offline from file://. Audio only starts after the first user gesture (browser policy). */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var A = LX.Audio = {};
  var AC = root.AudioContext || root.webkitAudioContext;
  var ctx = null, master = null, sfxBus = null, musBus = null, delayNode = null;
  var started = false, sfxVol = 0.7, musVol = 0.5, musicOn = true, perf = false, scene = 'title';
  var last = {}, voices = 0, MAX_VOICES = 24;
  A.available = !!AC;

  /* ---------------- lifecycle ---------------- */
  A.start = function () {
    if (started || !AC) return started;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.connect(master);
      /* simple feedback delay = cheap reverb for music */
      delayNode = ctx.createDelay(1.0); delayNode.delayTime.value = 0.42;
      var fb = ctx.createGain(); fb.gain.value = 0.34;
      var wet = ctx.createGain(); wet.gain.value = 0.28;
      delayNode.connect(fb); fb.connect(delayNode); delayNode.connect(wet); wet.connect(musBus);
      started = true;
      A.applyVolumes();
      if (ctx.state === 'suspended') ctx.resume();
      startMusic();
    } catch (e) { started = false; }
    return started;
  };
  A.isStarted = function () { return started; };
  A.suspend = function () { if (started && ctx.state === 'running') ctx.suspend(); };
  A.resume = function () { if (started && ctx.state === 'suspended') ctx.resume(); };

  /* volumes come from the settings (0..100) */
  A.setVolumes = function (sfx, music) {
    sfxVol = Math.max(0, Math.min(100, sfx)) / 100; musVol = Math.max(0, Math.min(100, music)) / 100;
    A.applyVolumes();
  };
  A.applyVolumes = function () {
    if (!started) return;
    sfxBus.gain.setTargetAtTime(sfxVol * sfxVol, ctx.currentTime, 0.05);   // perceptual curve
    musBus.gain.setTargetAtTime((musicOn ? 1 : 0) * musVol * musVol * 0.9, ctx.currentTime, 0.08);
  };
  A.setPerformance = function (on) { perf = !!on; };
  /* 'title' | 'battle' | 'boss' | 'tower' */
  A.setScene = function (s) { if (scene !== s) scene = s; };

  /* ---------------- helpers ---------------- */
  function env(gain, t, a, peak, d, sustainLevel, rel) {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + a);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustainLevel || 0.0001), t + a + d);
    if (rel) gain.gain.exponentialRampToValueAtTime(0.0001, t + a + d + rel);
    return gain;
  }
  function osc(type, freq, t, dur, gainNode) {
    voices++;
    var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    o.connect(gainNode); o.start(t); o.stop(t + dur + 0.05);
    o.onended = function () { voices = Math.max(0, voices - 1); };
    return o;
  }
  function noiseBuffer() {
    if (A._noise) return A._noise;
    var len = ctx.sampleRate * 1.5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A._noise = buf; return buf;
  }
  function noise(t, dur, peak, filterFreq, type, dest) {
    var src = ctx.createBufferSource(); voices++; src.buffer = noiseBuffer();
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
    var g = ctx.createGain(); env(g, t, 0.005, peak, dur, 0.0001, 0.02);
    src.connect(f); f.connect(g); g.connect(dest || sfxBus);
    src.start(t); src.stop(t + dur + 0.1);
    src.onended = function () { voices = Math.max(0, voices - 1); };
    return { src: src, filter: f };
  }
  function tone(type, f0, f1, t, dur, peak, dest, a) {
    var g = ctx.createGain(); env(g, t, a || 0.008, peak, dur, 0.0001, 0.03);
    g.connect(dest || sfxBus);
    var o = osc(type, f0, t, dur, g);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    return o;
  }

  /* ---------------- sound effects ---------------- */
  var THROTTLE = { hit: 0.07, crit: 0.09, kill: 0.08, coin: 0.05, heal: 0.15, shoot: 0.06, tower: 0.08, skill: 0.12, click: 0.04, bosshit: 0.12, wallhit: 0.15, ui: 0.05, evolve: 0.2, down: 0.3, spawn: 0.2, meteor: 0.08 };
  var SFX = {
    click: function (t) { tone('sine', 660, 330, t, 0.07, 0.22); },
    ui: function (t) { tone('triangle', 520, 700, t, 0.09, 0.16); },
    hit: function (t) { if (perf) { tone('square', 180, 90, t, 0.05, 0.08); return; } noise(t, 0.07, 0.16, 1800); tone('triangle', 200, 80, t, 0.08, 0.16); },
    crit: function (t) { noise(t, 0.11, 0.26, 3200); tone('sawtooth', 500, 140, t, 0.14, 0.12); },
    kill: function (t) { noise(t, 0.16, 0.14, 900, 'lowpass'); tone('triangle', 300, 60, t, 0.18, 0.12); },
    shoot: function (t) { noise(t, 0.05, 0.07, 4200, 'highpass'); tone('sine', 900, 400, t, 0.05, 0.05); },
    magic: function (t) { tone('sine', 700, 1400, t, 0.16, 0.08); tone('sine', 1050, 2100, t + 0.02, 0.14, 0.05); },
    coin: function (t) { tone('sine', 1250, 1250, t, 0.08, 0.14); tone('sine', 1870, 1870, t + 0.07, 0.12, 0.12); },
    heal: function (t) { tone('sine', 500, 900, t, 0.25, 0.09); tone('sine', 750, 1350, t + 0.05, 0.2, 0.06); },
    skill: function (t) { if (perf) { tone('sawtooth', 300, 900, t, 0.2, 0.08); return; } noise(t, 0.3, 0.14, 1500, 'bandpass'); tone('triangle', 280, 880, t, 0.25, 0.12); },
    meteor: function (t) { noise(t, 0.35, 0.25, 300, 'lowpass'); tone('sine', 90, 40, t, 0.3, 0.2); },
    levelup: function (t) { [523, 659, 784, 1046].forEach(function (f, i) { tone('triangle', f, f, t + i * 0.07, 0.18, 0.12); }); },
    evolve: function (t) { [392, 523, 659, 784, 1046, 1318].forEach(function (f, i) { tone('sawtooth', f, f, t + i * 0.06, 0.22, 0.06); }); noise(t + 0.25, 0.4, 0.15, 3000, 'highpass'); },
    pick: function (t) { tone('triangle', 880, 1320, t, 0.14, 0.1); },
    boss: function (t) { tone('sawtooth', 55, 55, t, 1.3, 0.2); tone('sawtooth', 82, 82, t, 1.3, 0.12); noise(t, 0.8, 0.18, 160, 'lowpass'); },
    bosshit: function (t) { tone('sine', 120, 45, t, 0.22, 0.24); noise(t, 0.12, 0.16, 700); },
    wallhit: function (t) { noise(t, 0.14, 0.2, 500, 'lowpass'); tone('triangle', 140, 60, t, 0.14, 0.18); },
    spawn: function (t) { tone('sine', 160, 320, t, 0.2, 0.06); },
    down: function (t) { tone('sawtooth', 300, 80, t, 0.5, 0.12); },
    tower: function (t) { noise(t, 0.06, 0.08, 2500); },
    error: function (t) { tone('square', 160, 120, t, 0.12, 0.07); },
    upgrade: function (t) { tone('triangle', 520, 520, t, 0.1, 0.1); tone('triangle', 780, 780, t + 0.09, 0.16, 0.1); },
    equip: function (t) { noise(t, 0.1, 0.16, 5000, 'highpass'); tone('square', 1800, 900, t, 0.08, 0.04); },
    claim: function (t) { tone('sine', 880, 880, t, 0.1, 0.1); tone('sine', 1174, 1174, t + 0.08, 0.1, 0.1); tone('sine', 1760, 1760, t + 0.16, 0.22, 0.1); },
    gacha: function (t) { for (var i = 0; i < 8; i++) tone('sine', 1500 + Math.random() * 1500, 2500, t + i * 0.09, 0.16, 0.05); noise(t, 0.9, 0.08, 5000, 'highpass'); },
    reveal: function (t, rar) { var n = 2 + (rar || 0) * 1.5; for (var i = 0; i < n; i++) tone('triangle', 600 + i * 140, 600 + i * 140, t + i * 0.06, 0.2, 0.07); if (rar >= 4) tone('sawtooth', 80, 80, t, 0.6, 0.1); },
    victory: function (t) { [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone('triangle', f, f, t + i * 0.11, 0.25, 0.12); }); },
    defeat: function (t) { [392, 330, 262, 196].forEach(function (f, i) { tone('sawtooth', f, f * 0.97, t + i * 0.2, 0.35, 0.07); }); },
    wave: function (t) { tone('sine', 784, 784, t, 0.14, 0.07); tone('sine', 1046, 1046, t + 0.1, 0.22, 0.07); },
    summon: function (t) { tone('sine', 300, 900, t, 0.3, 0.08); tone('sine', 450, 1350, t + 0.05, 0.3, 0.05); },
    achievement: function (t) { [784, 988, 1175, 1568].forEach(function (f, i) { tone('triangle', f, f, t + i * 0.08, 0.3, 0.1); }); }
  };
  /* play a named effect (throttled per name so hundreds of hits per second stay audible) */
  A.sfx = function (name, arg) {
    if (!started || sfxVol <= 0.001) return;
    var t = ctx.currentTime;
    if (THROTTLE[name] && last[name] !== undefined && t - last[name] < THROTTLE[name]) return;
    var fn = SFX[name]; if (!fn) return;
    if (voices > MAX_VOICES) return;
    last[name] = t;
    try { fn(t, arg); } catch (e) { /* ignore */ }
  };

  /* ---------------- generative music ---------------- */
  /* 8-bar loop in D minor over i - VI - III - VII, 84 BPM. Bars are scheduled one step (8th note) ahead. */
  var BPM = 84, STEP = 60 / BPM / 2, step = 0, nextNote = 0, timer = null, chordIdx = 0;
  var CHORDS = [   /* [bass, pad notes] in Hz, D minor scale */
    { bass: 73.42, pad: [146.83, 174.61, 220.00, 293.66] },   /* Dm */
    { bass: 58.27, pad: [116.54, 146.83, 174.61, 233.08] },   /* Bb */
    { bass: 87.31, pad: [130.81, 174.61, 220.00, 261.63] },   /* F  */
    { bass: 65.41, pad: [130.81, 196.00, 261.63, 329.63] }    /* C  */
  ];
  var PENTA = [293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
  var STEPS_PER_BAR = 8, BARS = 8;   /* chord changes every 2 bars */

  function padNote(freq, t, dur, peak) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200; f.connect(g); g.connect(musBus);
    g.connect(delayNode);
    osc('triangle', freq, t, dur, f);
    if (!perf) { var d = ctx.createGain(); d.gain.value = 0.5; d.connect(f); osc('sawtooth', freq * 1.004, t, dur, d); osc('sawtooth', freq * 0.996, t, dur, d); }
  }
  function pluck(freq, t, dur, peak) {
    var g = ctx.createGain(); env(g, t, 0.005, peak, dur, 0.0001, 0.02);
    g.connect(musBus); g.connect(delayNode);
    osc('sine', freq, t, dur, g);
    if (!perf) { var g2 = ctx.createGain(); g2.gain.value = 0.25; g2.connect(g); osc('triangle', freq * 2, t, dur, g2); }
  }
  function bassNote(freq, t, dur) {
    var g = ctx.createGain(); env(g, t, 0.02, 0.16, dur, 0.0001, 0.05); g.connect(musBus);
    osc('sine', freq, t, dur, g);
    if (!perf) { var d = ctx.createGain(); d.gain.value = 0.3; d.connect(g); osc('triangle', freq, t, dur, d); }
  }
  function percussion(t, strong) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuffer();
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = strong ? 500 : 2200;
    var g = ctx.createGain(); env(g, t, 0.003, strong ? 0.1 : 0.04, strong ? 0.12 : 0.04, 0.0001, 0.02);
    src.connect(f); f.connect(g); g.connect(musBus); src.start(t); src.stop(t + 0.2);
  }
  function scheduleStep() {
    if (!started || !musicOn || musVol <= 0.001) return;
    var t = nextNote, chord = CHORDS[chordIdx], inBar = step % STEPS_PER_BAR, bar = Math.floor(step / STEPS_PER_BAR) % BARS;
    if (inBar === 0 && bar % 2 === 0) { chordIdx = Math.floor(bar / 2) % CHORDS.length; chord = CHORDS[chordIdx]; }
    /* pad: sustain the chord for two bars, re-voiced every 2 bars */
    if (inBar === 0 && bar % 2 === 0) chord.pad.forEach(function (f, i) { padNote(f, t + i * 0.02, STEP * 16, 0.045); });
    /* bass on beats 1 and 3 */
    if (inBar === 0 || inBar === 4) bassNote(chord.bass, t, STEP * 3.5);
    /* arpeggio: sparse on title, denser in battle, busy on boss */
    var dens = scene === 'boss' ? 1 : scene === 'battle' || scene === 'tower' ? 0.75 : 0.4;
    if (inBar !== 7 && Math.random() < dens && (scene !== 'title' || inBar % 2 === 0)) {
      var pool = chord.pad.map(function (f) { return f * 2; }).concat(PENTA.slice(2, 8));
      pluck(pool[Math.floor(Math.random() * pool.length)], t, 0.5, scene === 'title' ? 0.05 : 0.04);
    }
    /* percussion pulse only during battles */
    if (scene !== 'title') percussion(t, inBar === 0 || inBar === 4);
    if (scene === 'boss' && (inBar === 2 || inBar === 6)) tone('sawtooth', chord.bass * 2, chord.bass * 2, t, 0.12, 0.025, musBus);
  }
  function startMusic() {
    if (timer) return;
    nextNote = ctx.currentTime + 0.1; step = 0; chordIdx = 0;
    timer = root.setInterval(function () {
      if (!started) return;
      if (ctx.state !== 'running') { nextNote = ctx.currentTime + 0.1; return; }
      while (nextNote < ctx.currentTime + 0.25) { scheduleStep(); nextNote += STEP; step++; }
    }, 60);
  }
  A.stopMusic = function () { if (timer) { root.clearInterval(timer); timer = null; } };
  A.setMusicOn = function (on) { musicOn = !!on; A.applyVolumes(); if (on && started) startMusic(); };
})(typeof window !== 'undefined' ? window : globalThis);
