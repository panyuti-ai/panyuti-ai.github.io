// All sounds are made here, there are no recordings. Inside there is air. Outside there is none: you only hear your suit and the radio.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)),
  hz = n => 440 * 2 ** ((n - 69) / 12),
  rng = s => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
// three records. ch: chords (one per bar), mel: which notes the tune may use
export const RECORDS = [
  {
    name: 'Far Side',
    bpm: 58,
    beats: 4,
    ch: [
      [45, 52, 59, 60, 64],
      [41, 48, 57, 60, 64],
      [48, 55, 59, 62, 64],
      [43, 50, 59, 62, 66],
    ],
    mel: [69, 71, 72, 76, 79, 81, 84],
    dens: 0.42,
    pad: 0.1,
    keys: 0,
    bass: 0.12,
    drum: 0,
    seed: 3,
  },
  {
    name: 'One Sixth',
    bpm: 84,
    beats: 3,
    ch: [
      [50, 57, 60, 65, 69],
      [43, 53, 59, 62, 69],
      [48, 55, 59, 64, 67],
      [45, 55, 61, 64, 70],
      [50, 57, 60, 65, 72],
      [46, 53, 57, 62, 69],
      [48, 58, 62, 64, 67],
      [41, 57, 60, 64, 67],
    ],
    mel: [69, 72, 74, 76, 77, 79, 81, 84],
    dens: 0.55,
    pad: 0.03,
    keys: 0.16,
    bass: 0.17,
    drum: 0.4,
    seed: 11,
  },
  {
    name: '29.5 Days',
    bpm: 72,
    beats: 4,
    ch: [
      [53, 60, 64, 67, 72],
      [52, 59, 62, 67, 71],
      [50, 57, 60, 65, 69],
      [48, 55, 59, 64, 67],
      [46, 53, 57, 62, 69],
      [45, 52, 60, 64, 67],
      [43, 53, 57, 60, 65],
      [48, 55, 58, 64, 69],
    ],
    mel: [72, 74, 76, 79, 81, 84, 86],
    dens: 0.5,
    pad: 0.035,
    keys: 0.15,
    bass: 0.2,
    drum: 1,
    seed: 23,
  },
];
const EVEN = {
  step: 2.3,
  jump: 2.6,
  click: 3.4,
  switch: 1.6,
  open: 2.6,
  close: 2.6,
  pip: 2.6,
  swing: 3,
  count: 3.6,
  ping: 3.2,
  knock: 0.7,
  quack: 2.4,
  vent: 0.8,
  hit: 1.4,
  pour: 1.6,
  steam: 1.2,
  grow: 1.3,
  thud: 1.3,
  plant: 1.2,
};
export class Sound {
  constructor() {
    this.on = false;
    this.where = 'room';
    this.track = -1;
  }
  start(Ctx = window.AudioContext || window.webkitAudioContext, given) {
    if (this.c) {
      this.c.resume?.();
      return !!this.c;
    }
    if (!given && !Ctx) return false;
    let c;
    try {
      c = this.c = given || new Ctx();
    } catch {
      return false; // no loudspeaker, or too many pages with sound
    }
    const G = v => {
        const g = c.createGain();
        g.gain.value = v;
        return g;
      },
      F = (t, f, q = 0.7) => {
        const b = c.createBiquadFilter();
        b.type = t;
        b.frequency.value = f;
        b.Q.value = q;
        return b;
      };
    this.G = G;
    this.F = F;
    this.master = G(this.on ? 1 : 0);
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -14;
    lim.ratio.value = 5;
    lim.release.value = 0.25;
    this.master.connect(lim).connect(c.destination);
    const n = c.sampleRate * 2,
      nb = (this.noise = c.createBuffer(1, n, c.sampleRate)),
      d = nb.getChannelData(0),
      r = rng(7);
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const q = ir.getChannelData(k);
      for (let i = 0; i < q.length; i++) {
        const t = i / c.sampleRate;
        q[i] = (r() * 2 - 1) * Math.exp(-t * 4.2) * Math.min(1, t * 300) * 0.5;
      }
    }
    const rev = (this.rev = c.createConvolver());
    rev.buffer = ir;
    const wet = G(0.5);
    rev.connect(wet);
    this.air = G(1);
    wet.connect(this.air);
    this.air.connect(this.master); // sounds in the room
    this.suit = G(1);
    const sf = F('lowpass', 420, 0.8);
    this.suit.connect(sf).connect(this.master); // what comes through your boots
    this.radio = G(1);
    const a = F('highpass', 380),
      b = F('lowpass', 2900, 1.1);
    this.radio.connect(a).connect(b).connect(this.master); // helmet speaker
    this.mus = G(0.9);
    this.musAir = G(1);
    this.musRad = G(0);
    this.mus.connect(this.musAir).connect(this.air);
    this.mus.connect(this.musRad).connect(this.radio);
    this.musSend = G(0.4);
    this.mus.connect(this.musSend).connect(rev);
    // the room hums a little, the suit breathes
    const loop = (f, g, to) => {
      const s = c.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      const o = G(g);
      s.connect(f).connect(o).connect(to);
      s.start();
      return o;
    };
    this.hum = G(1);
    this.hum.connect(this.air);
    loop(F('lowpass', 150), 0.03, this.hum);
    const o = c.createOscillator();
    o.frequency.value = 58;
    const og = G(0.01);
    o.connect(og).connect(this.hum);
    o.start();
    this.breath = G(0);
    this.breath.connect(this.master);
    const bf = F('bandpass', 620, 0.8),
      bg = loop(bf, 0.02, this.breath),
      l = c.createOscillator(),
      lg = G(0.018),
      lf = G(260);
    l.frequency.value = 0.23;
    l.connect(lg).connect(bg.gain);
    l.connect(lf).connect(bf.frequency);
    l.start();
    this.space(this.where, 0);
    return true;
  }
  toggle(v = !this.on) {
    this.on = v;
    if (v && !this.start()) this.on = v = false;
    if (this.c) {
      this.c.resume?.();
      this.master.gain.setTargetAtTime(v ? 1 : 0, this.c.currentTime, 0.08);
    }
    return v;
  }
  pause(v) {
    if (!this.c || !this.on) return;
    v ? this.c.suspend?.() : this.c.resume?.();
  }
  // leaving the room: the air gets thin and everything goes silent
  space(where, s = 1.6) {
    this.where = where;
    if (!this.c) return;
    const t = this.c.currentTime,
      k = Math.max(0.01, s / 3),
      out = where === 'out';
    this.air.gain.setTargetAtTime(out ? 0 : 1, t, k);
    this.hum.gain.setTargetAtTime(out ? 0 : 1, t, k);
    this.breath.gain.setTargetAtTime(out ? 1 : 0, t, k);
    this.musRad.gain.setTargetAtTime(out ? 0.34 : 0, t, k);
  }
  env(g, t, a, d, v) {
    v *= this.even || 1;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  tone(f, d, v, o = {}) {
    const c = this.c,
      t = o.t ?? c.currentTime,
      x = c.createOscillator(),
      g = this.G(0);
    x.type = o.type || 'sine';
    x.frequency.setValueAtTime(f, t);
    if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + d);
    this.env(g, t, o.a || 0.005, d, v);
    x.connect(g).connect(o.out || this.air);
    if (o.wet) {
      const s = this.G(o.wet);
      g.connect(s).connect(this.rev);
    }
    x.start(t);
    x.stop(t + d + 0.1 + (o.a || 0));
    return g;
  }
  hiss(type, f, d, v, o = {}) {
    const c = this.c,
      t = o.t ?? c.currentTime,
      s = c.createBufferSource(),
      b = this.F(type, f, o.q || 0.8),
      g = this.G(0);
    s.buffer = this.noise;
    s.loop = true;
    if (o.to) {
      b.frequency.setValueAtTime(f, t);
      b.frequency.exponentialRampToValueAtTime(o.to, t + d);
    }
    this.env(g, t, o.a || 0.004, d, v);
    s.connect(b)
      .connect(g)
      .connect(o.out || this.air);
    s.start(t, Math.random() * 1.5);
    s.stop(t + d + 0.1 + (o.a || 0));
  }
  // soft electric piano: one tone bends another
  key(n, t, d, v, out = this.mus) {
    const c = this.c,
      x = c.createOscillator(),
      m = c.createOscillator(),
      mg = this.G(0),
      g = this.G(0),
      f = hz(n);
    x.frequency.value = f;
    m.frequency.value = f * (n > 70 ? 3 : 1);
    mg.gain.setValueAtTime(f * 1.5 * v * 5, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
    m.connect(mg).connect(x.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0006, t + d);
    x.connect(g).connect(out);
    x.start(t);
    m.start(t);
    x.stop(t + d + 0.05);
    m.stop(t + d + 0.05);
  }
  // an animal's voice: a throat that buzzes and a mouth that opens and closes. list: [when, pitch, mouth, how loud]
  voice(list, v, o = {}) {
    const c = this.c,
      t = o.t ?? c.currentTime,
      k = o.k || 1,
      x = c.createOscillator(),
      g = this.G(0),
      draw = (at, i, m = 1) =>
        list.forEach(q => (q === list[0] ? at.setValueAtTime(q[i] * m, t) : at.linearRampToValueAtTime(q[i] * m, t + q[0])));
    x.type = 'sawtooth';
    draw(x.frequency, 1, k);
    draw(g.gain, 3, v * (this.even || 1));
    for (const [m, q, l] of [
      [1, 3.5, 1],
      [2.6, 5, 0.45],
    ]) {
      const f = this.F('bandpass', 900, q);
      draw(f.frequency, 2, m * k);
      x.connect(f).connect(this.G(l)).connect(g);
    }
    g.connect(o.out || this.air);
    if (o.wet) g.connect(this.G(o.wet)).connect(this.rev);
    x.start(t);
    x.stop(t + list.at(-1)[0] + 0.05);
  }
  fx(name, p = {}) {
    if (!this.on || !this.c) return;
    const t = this.c.currentTime,
      out = this.where === 'out',
      S = this.suit,
      R = this.radio,
      r = Math.random,
      near = p.near ?? 1,
      say = (list, v, o) => this.voice(list, v * near, { out: out ? R : this.air, wet: out ? 0 : 0.25, ...o });
    const f = {
      step: () =>
        out
          ? (this.tone(68 + r() * 10, 0.16, 0.24 * cl(p.hit || 0.3, 0.2, 1.6), { to: 40, out: S }),
            this.hiss('lowpass', 900, 0.12, 0.16, { out: S }))
          : (this.tone(118 + r() * 16, 0.07, 0.07, { to: 70 }), this.hiss('bandpass', 900 + r() * 300, 0.04, 0.02)),
      jump: () => this.hiss('lowpass', out ? 500 : 1200, 0.22, out ? 0.16 : 0.03, { a: 0.04, out: out ? S : this.air }),
      // a mattress: springs, and a lot of blanket
      bed: () => (
        this.tone(74, 0.22, 0.26, { to: 44, out: S }),
        this.hiss('lowpass', 420, 0.34, 0.22, { a: 0.02 }),
        [0, 0.05, 0.11].forEach((d, i) => this.tone(310 + i * 70, 0.12, 0.012, { t: t + d, to: 240 + i * 50, type: 'triangle', wet: 0.2 }))
      ),
      land: () => (
        this.tone(62, 0.3, 0.42, { to: 34, out: S }),
        out || this.tone(80, 0.2, 0.16, { to: 46 }),
        this.hiss('lowpass', 600, 0.3, 0.2, { out: S })
      ),
      click: () => this.hiss('bandpass', 2600, 0.025, 0.1, { q: 2 }),
      switch: () => (this.hiss('bandpass', 1900, 0.02, 0.3, { q: 3 }), this.tone(420, 0.03, 0.08, { type: 'square', t: t + 0.012 })),
      open: () => this.tone(520, 0.09, 0.035, { to: 760, wet: 0.4 }),
      close: () => this.tone(640, 0.08, 0.03, { to: 430, wet: 0.3 }),
      door: () => {
        this.hiss('bandpass', 1500, 1.1, 0.13, { to: 380, a: 0.05, q: 0.6 });
        this.tone(70, 1.0, 0.11, { a: 0.1, to: 92 });
        this.tone(58, 0.16, 0.3, { t: t + 1.05, to: 40, out: S });
      },
      vent: () => this.hiss('highpass', 2200, 3.2, 0.16, { to: 5200, a: 0.12 }),
      pip: () => this.tone(880, 0.09, 0.05, { type: 'triangle' }),
      hello: () =>
        [0, 1, 2, 3].forEach(i =>
          this.tone([660, 880, 780, 1180][i] * (p.low ? 0.75 : 1), 0.1, 0.07, {
            type: 'triangle',
            t: t + i * 0.11,
            out: out ? R : this.air,
            to: [700, 860, 900, 1320][i] * (p.low ? 0.75 : 1),
            wet: out ? 0 : 0.3,
          }),
        ),
      ask: () =>
        [0, 1, 2].forEach(i =>
          this.tone([520, 560, 640][i], 0.09, 0.06, { type: 'triangle', t: t + i * 0.1, to: [540, 600, 980][i], out: R }),
        ),
      knock: () =>
        [0, 0.16, 0.32].forEach(
          d => (this.tone(310, 0.07, 0.22, { t: t + d, to: 240, wet: 0.3 }), this.hiss('bandpass', 1500, 0.02, 0.12, { t: t + d })),
        ),
      shake: () =>
        [0, 1, 2, 3, 4, 5, 6].forEach(i =>
          this.tone(hz(84 + [0, 4, 7, 11, 12, 16, 19][i]), 1.5, 0.022, { t: t + i * 0.07 + r() * 0.04, wet: 0.8 }),
        ),
      // a thin line of tea falls into a cup. the fuller the cup, the higher it sings
      pour: () => {
        const s = t + 2.05,
          d = 3.3;
        this.hiss('bandpass', 620, d, 0.05, { t: s, a: 0.25, to: 1900, q: 3.2 });
        this.hiss('highpass', 3800, d, 0.007, { t: s, a: 0.3 });
        for (let i = 0; i < 34; i++) {
          const k = i / 34;
          this.tone(480 + k * 620 + r() * 260, 0.045 + r() * 0.03, 0.006 + r() * 0.012, {
            t: s + k * d + r() * 0.08,
            to: 700 + k * 900 + r() * 200,
            wet: 0.25,
          });
        }
        for (const [q, v] of [
          [0.95, 0.05],
          [6.95, 0.09],
        ])
          this.tone(q < 1 ? 1300 : 900, 0.05, v, { t: t + q, to: 500, type: 'triangle', wet: 0.3 });
      },
      steam: () => this.hiss('highpass', 3000, 1.6, 0.03, { a: 0.5 }),
      swing: () => this.hiss('bandpass', 420, 0.2, 0.1, { a: 0.08, to: 900, out: S }),
      hit: () => (this.tone(210, 0.06, 0.5, { to: 90, out: S }), this.hiss('bandpass', 1500, 0.02, 0.25, { out: S })),
      thud: () => this.tone(54, 0.35, 0.34, { to: 32, out: S }),
      ping: () => this.tone(1046, 0.32, 0.09, { out: out ? R : this.air, wet: 0.3 }),
      pong: () => [0, 0.14].forEach(d => this.tone(1568, 0.34, 0.08, { t: t + d, out: out ? R : this.air, wet: 0.3 })),
      rocket: () => {
        this.hiss('lowpass', 160, 6.5, 0.95, { a: 0.9, to: 60, out: S, q: 0.5 });
        this.tone(38, 6, 0.32, { a: 0.8, to: 26, out: S });
        this.hiss('bandpass', 620, 5.6, 0.3, { a: 0.7, to: 240, out: R, q: 0.5 });
      },
      count: () => this.tone(p.last ? 1318 : 659, p.last ? 0.5 : 0.12, 0.07, { out: R, type: 'triangle' }),
      star: () => this.key(p.n || 76, t, 2.6, 0.1, R),
      plant: () => (this.tone(90, 0.2, 0.4, { to: 48, out: S }), this.tone(784, 0.3, 0.05, { t: t + 0.15, out: R })),
      shot: () => [0, 0.09].forEach((d, i) => this.hiss('bandpass', i ? 1700 : 2600, 0.035, 0.22, { t: t + d, q: 2, out: this.master })),
      win: () => [72, 76, 79, 84].forEach((n, i) => this.key(n, t + i * 0.11, 1.6, 0.1, out ? R : this.air)),
      motor: () => 0,
      notch: () => (
        this.hiss('bandpass', 1150, 0.03, 0.34, { q: 2.2, out: out ? this.master : this.air }),
        this.tone(190, 0.07, 0.2, { to: 120, out: out ? S : this.air })
      ),
      pop: () => (
        this.tone(340, 0.16, 0.3, { to: 70, out: S }),
        this.hiss('bandpass', 900, 0.16, 0.2, { to: 300, out: S }),
        this.tone(1200, 0.1, 0.05, { to: 420, type: 'triangle', out: R })
      ),
      jet: () => (
        this.hiss('lowpass', 210, 2.1, 0.3, { a: 0.25, to: 90, out: S, q: 0.6 }),
        this.hiss('bandpass', 760, 1.9, 0.07, { a: 0.25, to: 380, out: R, q: 0.6 })
      ),
      quack: () => this.tone(420, 0.14, 0.1, { type: 'sawtooth', to: 260, out: R }),
      grow: () => this.key([72, 74, 76, 79, 81, 84][(r() * 6) | 0], t, 1.2, 0.035, R),
      // Mocha and the puppy. outside they have a radio in the helmet, too
      mew: () =>
        say(
          p.sad
            ? [
                [0, 700, 900, 0],
                [0.07, 830, 1300, 0.6],
                [0.3, 780, 1400, 0.85],
                [0.62, 560, 820, 0],
              ]
            : [
                [0, 660, 820, 0],
                [0.04, 760, 1050, 0.6],
                [0.13, 1010, 2000, 1],
                [0.27, 920, 1550, 0.8],
                [0.41, 660, 880, 0],
              ],
          0.3,
          { k: 0.94 + r() * 0.14 },
        ),
      woof: () => {
        if (p.sad)
          return say(
            [
              [0, 860, 1100, 0],
              [0.12, 1120, 1450, 0.5],
              [0.36, 960, 1250, 0.75],
              [0.6, 1100, 1400, 0.4],
              [0.82, 740, 950, 0],
            ],
            0.2,
            {
              k: 0.95 + r() * 0.1,
            },
          );
        const k = 0.95 + r() * 0.1;
        for (const [d, q, l] of r() < 0.6
          ? [
              [0, 1, 1],
              [0.19, 1.07, 0.85],
            ]
          : [[0, 1, 1]]) {
          say(
            [
              [0, 340, 620, 0],
              [0.014, 560, 1150, 1],
              [0.06, 480, 1300, 0.85],
              [0.13, 270, 600, 0],
            ],
            0.5 * l,
            { t: t + d, k: k * q },
          );
          this.hiss('bandpass', 1500, 0.05, 0.07 * near * l, { t: t + d, out: out ? R : this.air });
        }
      },
      huff: () =>
        [0, 1, 2, 3].forEach(i =>
          this.hiss('bandpass', i % 2 ? 1250 : 1900, 0.09, 0.11 * near * (i % 2 ? 0.7 : 1), {
            t: t + i * 0.16,
            a: 0.03,
            q: 1.1,
            out: out ? R : this.air,
          }),
        ),
      purr: () => {
        const x = this.c.createOscillator(),
          b = this.F('lowpass', 330, 0.7),
          g = this.G(0),
          v = 0.4 * near;
        x.type = 'sawtooth';
        x.frequency.value = 23 + r() * 4;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + 0.35);
        g.gain.linearRampToValueAtTime(v * 0.75, t + 1.15);
        g.gain.linearRampToValueAtTime(0, t + 1.65);
        x.connect(b)
          .connect(g)
          .connect(out ? S : this.air);
        x.start(t);
        x.stop(t + 1.7);
      },
      // a helmet goes on, or off
      plop: () => (
        this.tone(p.up ? 250 : 560, 0.07, 0.17 * near, { to: p.up ? 640 : 230 }),
        this.hiss('bandpass', 2100, 0.02, 0.12 * near, { q: 2, t: t + 0.05 })
      ),
      paws: () => {
        const b = Math.min(1, p.big || 0.6);
        this.tone(185 - 60 * b + r() * 20, 0.05, 0.13 * near * b, { to: 90 - 25 * b, out: out ? S : this.air });
      },
      // you whistle: come, or go home
      call: () =>
        (p.up === false
          ? [
              [1760, 1500],
              [1400, 1090],
            ]
          : [
              [1100, 1430],
              [1500, 2050],
            ]
        ).forEach(([a, b], i) =>
          this.tone(a, 0.13, 0.075, { to: b, a: 0.025, t: t + i * 0.17, out: out ? R : this.air, wet: out ? 0 : 0.35 }),
        ),
    }[name];
    this.even = EVEN[name] || 1;
    f?.();
    this.even = 1;
  }
  // the rover's motor follows its speed, you feel it in the seat
  motor(v) {
    if (!this.on || !this.c) return;
    if (!this.mo) {
      const o = this.c.createOscillator(),
        o2 = this.c.createOscillator(),
        g = this.G(0);
      o.type = 'sawtooth';
      o2.type = 'triangle';
      o.connect(g);
      o2.connect(g);
      g.connect(this.suit);
      o.start();
      o2.start();
      this.mo = { o, o2, g };
    }
    const t = this.c.currentTime,
      k = Math.abs(v);
    this.mo.o.frequency.setTargetAtTime(34 + k * 9, t, 0.1);
    this.mo.o2.frequency.setTargetAtTime(68 + k * 21, t, 0.1);
    this.mo.g.gain.setTargetAtTime(v === null ? 0 : 0.016 + Math.min(0.05, k * 0.006), t, 0.1);
    if (v === null) {
      const m = this.mo;
      this.mo = null;
      setTimeout(() => {
        m.o.stop();
        m.o2.stop();
      }, 600);
    }
  }
  // ---- records
  play(i) {
    this.stop();
    this.track = i;
    if (!this.c) return;
    const c = this.c,
      R = (this.rec = { ...RECORDS[i], i, r: rng(RECORDS[i].seed), bar: 0, t: c.currentTime + 0.5, last: 76 });
    const s = c.createBufferSource(),
      n = c.sampleRate * 3,
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0),
      r = rng(5);
    for (let k = 0; k < 46; k++) {
      const p = (r() * n) | 0,
        v = r() ** 3 * 0.5;
      for (let q = 0; q < 24 && p + q < n; q++) d[p + q] += (r() * 2 - 1) * v * Math.exp(-q / 6);
    }
    s.buffer = b;
    s.loop = true;
    const g = this.G(0.14);
    s.connect(g).connect(this.mus);
    s.start();
    R.crackle = s;
    R.out = this.G(1);
    R.out.connect(this.mus);
    this.tick();
  }
  stop() {
    if (this.rec) {
      this.rec.crackle.stop();
      const o = this.rec.out;
      o.gain.setTargetAtTime(0, this.c.currentTime, 0.12);
      setTimeout(() => o.disconnect(), 900);
      this.rec = null;
    }
    this.track = -1;
  }
  // called often: writes the next bars a little ahead of time
  tick() {
    const R = this.rec;
    if (!R || !this.c) return;
    while (R.t < this.c.currentTime + 1.2) this.bar(R);
  }
  bar(R) {
    const b = 60 / R.bpm,
      L = b * R.beats,
      t = R.t,
      ch = R.ch[R.bar % R.ch.length],
      r = R.r,
      c = this.c,
      o = R.out;
    if (R.pad)
      for (const n of ch.slice(1))
        for (const de of [-4, 5]) {
          const x = c.createOscillator(),
            g = this.G(0);
          x.type = 'triangle';
          x.frequency.value = hz(n);
          x.detune.value = de;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(R.pad * 0.3, t + L * 0.45);
          g.gain.linearRampToValueAtTime(0, t + L * 1.35);
          x.connect(g).connect(o);
          x.start(t);
          x.stop(t + L * 1.4);
        }
    if (R.bass) {
      const x = (n, at, d) => {
        const q = c.createOscillator(),
          g = this.G(0);
        q.type = 'sine';
        q.frequency.value = hz(n);
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(R.bass, at + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, at + d);
        q.connect(g).connect(o);
        q.start(at);
        q.stop(at + d + 0.05);
      };
      x(ch[0] - 12, t, L * 0.9);
      if (R.drum) x(ch[1] - 12, t + b * (R.beats - 1) + (R.beats === 4 ? b * 0.5 : 0), b * 0.7);
    }
    if (R.keys) {
      const hits = R.beats === 3 ? [0, 1, 2] : [0, 1.5, 2.5];
      hits.forEach((h, k) =>
        ch
          .slice(k && R.beats === 3 ? 2 : 1)
          .forEach((n, j) => this.key(n + (n < 55 ? 12 : 0), t + h * b + j * 0.011, b * (k ? 0.8 : 1.7), R.keys * (k ? 0.42 : 0.66), o)),
      );
    }
    const slots = R.beats * 2;
    for (let i = 0; i < slots; i++)
      if (r() < R.dens * (i % 2 ? 0.62 : 1) && !(R.bar % 8 === 7 && i > 3)) {
        const near = R.mel.map(m => [Math.abs(m - R.last) + r() * 6 + (m === R.last ? 5 : 0), m]).sort((p, q) => p[0] - q[0])[0][1];
        R.last = near;
        const at = t + (i * b) / 2 + (i % 2 ? b * 0.07 : 0);
        this.key(near, at, b * 2.4, 0.085 + r() * 0.05, o);
        this.key(near, at + b * 0.75, b * 1.6, 0.028, o);
      }
    if (R.drum)
      for (let i = 0; i < R.beats; i++) {
        const at = t + i * b;
        if (i === 0 || (R.beats === 4 && i === 2)) {
          const x = c.createOscillator(),
            g = this.G(0);
          x.frequency.setValueAtTime(96, at);
          x.frequency.exponentialRampToValueAtTime(42, at + 0.12);
          this.env(g, at, 0.003, 0.22, 0.3 * R.drum);
          x.connect(g).connect(o);
          x.start(at);
          x.stop(at + 0.3);
        } else this.hiss('highpass', 2400, 0.13, 0.04 * R.drum, { t: at, out: o });
        this.hiss('highpass', 7000, 0.035, 0.018 * R.drum, { t: at + b * 0.56, out: o });
      }
    R.t += L;
    R.bar++;
  }
}
