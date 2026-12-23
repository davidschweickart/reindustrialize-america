/* River bend. A fingerpicked 6/8 score and workshop cues generated on the device. */
(() => {
  'use strict';
  let ctx, out, cues, room, hiss, on = false, timer, wake, next, beat = 0;
  const strings = [];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const rand = () => 2 * Math.random() - 1;
  const bus = (to, volume = 1) => {
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(to);
    return g;
  };

  // Render short samples once. Higher partials decay faster, as on a steel string.
  function string(root, pick) {
    const sr = 24000, f = hz(root);
    const b = ctx.createBuffer(1, sr * (root < 50 ? 3 : 2), sr);
    const y = b.getChannelData(0);
    for (let n = 1; n <= 16 && n * f < 8100; n++) {
      const angle = 2 * Math.PI * n * f * (1 + .000035 * n * n) / sr;
      const damp = Math.exp(-(1.6 + n * .49 + n * n * .07) / sr);
      const ratio = 2 * Math.cos(angle) * damp, d2 = damp * damp;
      let prev = 0, cur = .59 * Math.sin(Math.PI * pick * n) * Math.sin(angle) / (n ** 1.28);
      const end = Math.min(y.length, Math.ceil(-8 / Math.log(damp)));
      for (let i = 0; i < end; i++) {
        y[i] += cur;
        const z = cur * ratio - prev * d2;
        prev = cur;
        cur = z;
      }
    }
    for (let i = 0; i < 600; i++) {
      y[i] = (y[i] + .04 * rand() * (1 - i / 600) ** 4) * Math.min(i / 48, 1);
    }
    return {root, b};
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = bus(ctx.destination, 0);
    cues = bus(out);
    // A low-pass tape echo behind the strings.
    const echo = ctx.createDelay(), filter = ctx.createBiquadFilter();
    echo.delayTime.value = .312;
    filter.frequency.value = 2050;
    room = bus(echo, .18);
    echo.connect(filter);
    filter.connect(out);
    filter.connect(bus(echo, .21));
    strings.length = 0;
    for (const m of [41, 50, 59, 68, 77]) strings.push(string(m, m < 60 ? .27 : .19));
    hiss = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand();
    // Wind over water. One quiet filtered noise source.
    const air = ctx.createBufferSource(), lp = ctx.createBiquadFilter();
    air.loop = true;
    air.buffer = hiss;
    lp.frequency.value = 590;
    lp.Q.value = -.5;
    air.connect(lp);
    lp.connect(bus(out, .027));
    air.start();
    beat = 0;
    next = ctx.currentTime + .04;
  }

  function pick(note, t, v, bend = 0, pan = 0, target = out) {
    const {root, b} = strings[Math.min(4, Math.max(0, Math.round((note - 41) / 9)))];
    const src = ctx.createBufferSource(), g = bus(target, v);
    src.buffer = b;
    const rate = 2 ** ((note - root + rand() * .018) / 12);
    src.playbackRate.setValueAtTime(rate * 2 ** (-bend / 12), t);
    src.playbackRate.exponentialRampToValueAtTime(rate * 1.008, t + (bend ? .095 : .002));
    src.playbackRate.exponentialRampToValueAtTime(rate, t + .17);
    if (target === out) g.connect(room);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      src.connect(p);
      p.connect(g);
    } else src.connect(g);
    src.start(t);
  }

  function tone(t, from, to, len, volume, shape = 'sine', attack = .003, target = cues) {
    const osc = ctx.createOscillator(), g = bus(target, 0);
    osc.type = shape;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + len * .65);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + len + .005);
  }

  function brush(t, pitch, len, v) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = bus(cues, 0);
    src.buffer = hiss;
    f.type = 'bandpass';
    f.frequency.value = pitch;
    f.Q.value = .85;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + .002);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    src.connect(f);
    f.connect(g);
    src.start(t, Math.random() * .3, len + .005);
  }

  // Each row is bass, alternate bass and four guitar strings. The melody
  // answers the guitar in short phrases with open measures between them.
  const chords = {
    D: [38,45,50,57,62,66], G: [43,50,55,59,62,67], A: [45,40,52,57,61,64],
    B: [47,42,54,59,62,66], F: [42,49,54,57,61,66], E: [40,47,52,55,59,64]
  };
  const verse = 'DDGGDBAADFGGDA' + 'DD' + 'BBGGDDEAGGDBGA' + 'DD';
  const lead = [
    [69,0,0,66,0,62], [64,0,66,0,0,0], [67,0,0,71,69,0], [67],
    [], [62,0,66,69,0,0], [73,0,71,69], [],
    [74,0,0,69,66,0], [64,0,0,66], [67,0,0,0,69,71], [62],
    [66,0,0,64,0,62], [61,0,0,0,59,61], [62], [],
    [71,0,0,69,0,66], [62,0,0,0,64,66], [67,0,0,62], [],
    [69,0,0,0,66,0], [74,0,0,0,73,0], [71,0,0,67], [69],
    [], [59,0,0,62,0,64], [66,0,0,69], [71,0,0,66],
    [67,0,0,0,66,0], [64,0,61,57,0,61], [62], []
  ];
  function score(i, t) {
    const bar = Math.floor(i / 6) % verse.length, step = i % 6;
    const chord = chords[verse[bar]], phrase = lead[bar];
    const arp = bar % 2 ? [0,3,4,1,5,3] : [0,2,4,1,3,4];
    if (step !== 5 || (bar % 4 !== 3 && !phrase[step])) {
      pick(chord[arp[step]], t + Math.random() * .009, (.93 + rand() * .07) * [ .29,.15,.18,.21,.16,.11 ][step], 0, -.22);
    }
    if (phrase[step]) {
      pick(phrase[step], t + .013, .34, step === 0 && bar % 3 === 0 ? .94 : .04, .22);
    }
    if (!step) {
      for (const m of chord.slice(2, 5)) {
        const f = hz(m - 12);
        tone(t, f * .996, f, 3.05, .027, 'triangle', .44, out);
      }
      if (bar === 7 || bar === 31) {
        for (const f of [294, 370, 440]) {
          tone(t, f * 1.02, f * .986, 3.2, .012, 'sine', .66, out);
        }
      }
    }
  }

  function tick() {
    if (!on || document.hidden || !ctx) return;
    const now = ctx.currentTime;
    if (next < now) next = now + .02;
    while (next < now + .25) {
      score(beat, next);
      next += .27 + (beat % 2 ? -.012 : .012);
      beat = (beat + 1) % (verse.length * 6);
    }
  }

  function sync() {
    clearInterval(timer);
    clearTimeout(wake);
    if (!ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    if (on && !document.hidden) {
      ctx.resume().catch(() => {});
      out.gain.setTargetAtTime(.85, now, .014);
      tick();
      timer = setInterval(tick, 105);
    } else {
      out.gain.setTargetAtTime(0, now, .003);
      if (!on) {
        cues.disconnect();
        cues = bus(out);
      }
      wake = setTimeout(() => ctx.suspend().catch(() => {}), 20);
    }
  }

  function enable(value) {
    try {
      on = !!value;
      if (on && (!ctx || ctx.state === 'closed')) init();
      sync();
    } catch {
      on = false;
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
    }
    return on;
  }

  function play(key) {
    if (!on || !ctx || document.hidden) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime + .003;
    switch (key) {
      case 'tap':
        tone(t, 645, 275, .07, .15, 'triangle');
        brush(t, 1750, .037, .17);
        break;
      case 'build':
        [0, .098, .25].forEach((dt, j) => {
          tone(t + dt, 185, 88, .16, .21, 'triangle');
          tone(t + dt, [588,740,880][j], [587,739,878][j], .3, .098);
          brush(t + dt, 2550, .09, .25);
        });
        break;
      case 'ship':
        brush(t, 980, .55, .12);
        [50,57,62,66].forEach((n,i) => pick(n, t + i * .074, .52, .07, 0, cues));
        break;
      case 'event':
        tone(t, 892, 880, .52, .11);
        tone(t + .17, 664, 659, .8, .135);
        brush(t, 2500, .13, .075);
        break;
      case 'undo':
        tone(t, 720, 330, .16, .14, 'triangle');
        brush(t, 1420, .1, .13);
        break;
      case 'win':
        [50,57,62,66,69,74].forEach((n,i) => pick(n, t + i * .102, .51, i === 5 ? 1 : 0, 0, cues));
        [293.66,369.99,440].forEach(f => tone(t + .49, f, f, 2, .073, 'triangle', .15));
        break;
      case 'loss':
        [62,57,52,47].forEach((n,i) => pick(n, t + i * .19, .48, 0, 0, cues));
        tone(t + .56, 125, 121, 1.95, .12, 'triangle', .07);
        break;
    }
  }
  document.addEventListener('visibilitychange', sync);
  window.sfx = { enable, play };
})();
