// works out every sound without a loudspeaker and measures it
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const r = await t.ev(async () => {
    const S = moon.snd.constructor,
      res = {},
      meas = b => {
        const a = b.getChannelData(0),
          z = b.getChannelData(1),
          n = a.length,
          sr = b.sampleRate;
        let pk = 0,
          sq = 0,
          dc = 0,
          bad = 0,
          last = 0,
          hot = 0;
        for (let i = 0; i < n; i++) {
          const v = a[i],
            w = z[i];
          if (v !== v) bad++;
          const m = Math.max(Math.abs(v), Math.abs(w));
          pk = Math.max(pk, m);
          sq += v * v;
          dc += v;
          if (m > 0.003) last = i;
          if (m > 0.98) hot++;
        }
        return {
          peak: +pk.toFixed(3),
          rms: +(20 * Math.log10(Math.sqrt(sq / n) + 1e-9)).toFixed(1),
          dc: +(dc / n).toFixed(4),
          end: +(last / sr).toFixed(2),
          hot,
          bad,
        };
      };
    const make = async (sec, fn, where = 'room') => {
      const c = new OfflineAudioContext(2, 44100 * sec, 44100),
        s = new S();
      s.on = true;
      s.where = where;
      s.start(null, c);
      s.space(where, 0);
      fn(s, c);
      return meas(await c.startRendering());
    };
    for (const i of [0, 1, 2])
      for (const w of ['room', 'out'])
        res[`record ${i} ${w}`] = await make(
          26,
          s => {
            s.play(i);
            while (s.rec.t < 26) s.bar(s.rec);
          },
          w,
        );
    res['room only'] = await make(8, () => {});
    res['suit only'] = await make(8, () => {}, 'out');
    for (const w of ['room', 'out'])
      for (const f of [
        'step',
        'jump',
        'land',
        'click',
        'switch',
        'open',
        'close',
        'door',
        'vent',
        'pip',
        'hello',
        'ask',
        'knock',
        'shake',
        'pour',
        'steam',
        'swing',
        'hit',
        'thud',
        'ping',
        'pong',
        'rocket',
        'count',
        'star',
        'plant',
        'shot',
        'win',
        'quack',
        'grow',
        'notch',
        'pop',
        'jet',
        'mew',
        'woof',
        'huff',
        'purr',
        'plop',
        'paws',
        'call',
      ])
        res[`${f} ${w}`] = await make(
          f === 'rocket' ? 8 : 4,
          s => {
            s.hum.disconnect();
            s.breath.disconnect();
            s.fx(f, {});
          },
          w,
        );
    res['motor 40 km/h'] = await make(
      4,
      s => {
        s.breath.disconnect();
        s.motor(11);
      },
      'out',
    );
    return res;
  });
  for (const [k, v] of Object.entries(r))
    console.log(
      k.padEnd(20),
      `peak ${String(v.peak).padEnd(6)} loud ${String(v.rms).padEnd(6)} dB  ends ${v.end}s${v.hot ? '  CLIPS ' + v.hot : ''}${v.bad ? '  NOT A NUMBER ' + v.bad : ''}${Math.abs(v.dc) > 0.01 ? '  DC ' + v.dc : ''}`,
    );
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
