// the hidden words, the letters and the numbers must work while a Chinese input method is on
const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 640, h: 360, store: { went: 1, met: 1 } });
  const { ev, go, idle } = t;
  let bad = 0;
  const say = (ok, ...a) => {
    if (!ok) bad++;
    console.log(ok ? 'ok   ' : 'WRONG', ...a);
  };
  const press = (w, mode) =>
    ev(
      ([w, mode]) => {
        for (const c of w) {
          const d = /\d/.test(c),
            code = d ? 'Digit' + c : 'Key' + c.toUpperCase(),
            key = mode === 'windows' ? 'Process' : mode === 'mac' ? 'ㄅㄆㄇㄈㄉㄊㄋㄌ'[c.charCodeAt(0) % 8] : c;
          for (const n of ['keydown', 'keyup'])
            document.body.dispatchEvent(
              new KeyboardEvent(n, { key, code, keyCode: mode === 'windows' ? 229 : c.charCodeAt(0), bubbles: true, cancelable: true }),
            );
        }
      },
      [w, mode],
    );
  await ev(() => {
    moon.place('porch');
  });
  await go(0.2);
  await idle();
  await go(0.6);
  const words = await ev(() => Object.keys(moon.outside.words()));
  console.log('words', words.join(' '));
  for (const mode of ['english', 'windows', 'mac']) {
    for (const w of words.slice(0, 4)) {
      await ev(() => {
        window.__hit = null;
        const o = moon.outside,
          k = o.__typed || (o.__typed = o.typed);
        o.typed = function (x) {
          const r = k.call(this, x);
          if (r) window.__hit = x;
          return r;
        };
      });
      await press(w, mode);
      const h = await ev(() => window.__hit);
      say(h && h.endsWith(w), mode.padEnd(8), 'word', w, '->', h);
      await go(1);
      await idle();
    }
    await ev(() => {
      if (moon.m !== 'walk') moon.act('quit');
    });
    await idle();
    await go(3);
    const a = await ev(() => {
      window.__p = null;
      const f = moon.__place || (moon.__place = moon.place);
      moon.place = function (k) {
        window.__p = k;
      };
      return 0;
    });
    await press('3', mode);
    const p = await ev(() => {
      const r = window.__p;
      moon.place = moon.__place;
      return r;
    });
    say(p === 'lamp3', mode.padEnd(8), 'number 3 ->', p);
  }
  await t.b.close();
  console.log('wrong', bad);
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
