// real clicks on the buttons in the panels: they must take you there
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, p } = t,
    out = [],
    click = async s => {
      await p.evaluate(s => {
        const b = document.querySelector(s);
        if (!b) throw new Error('no ' + s);
        b.click();
      }, s);
    },
    st = () =>
      ev(() => ({
        m: moon.m,
        area: moon.P.area,
        open: moon.ui.isOpen,
        x: +moon.P.eye.x.toFixed(1),
        z: +moon.P.eye.z.toFixed(1),
        head: moon.ui.isOpen ? moon.ui.head.querySelector('h2').textContent : '',
      })),
    ok = async (n, f) => {
      const s = await st();
      console.log((f(s) ? 'ok    ' : 'WRONG ') + n + (f(s) ? '' : ' ' + JSON.stringify(s)), Math.round((Date.now() - t.T0) / 1000) + ' s');
    },
    settle = async (s = 1) => {
      await go(0.2, 1 / 20);
      await ev(async () => {
        for (let i = 0, q = 0; i < 400 && q < 4; i++) {
          await window.go(0.1, 1 / 20);
          q = moon.cine.busy || moon.next ? 0 : q + 1;
        }
      });
      await go(s, 1 / 20);
    };
  await ev(() => {
    moon.place('desk');
  });
  await settle(0.2);
  await ev(() => {
    moon.act('about');
  });
  await go(0.3);
  await ev(() => {
    moon.act('things');
  });
  await settle(0.3);
  await ok('about, then things in the middle of the flight', s => s.head === 'Things I made' && s.m === 'panel');
  await click('[data-do=fix][data-arg=gobgp]');
  await go(0.3);
  await ok('a fix from the list', s => s.open && /\?$/.test(s.head));
  await click('[data-do=things]');
  await go(0.3);
  await ok('back to all', s => s.head === 'Things I made');
  await ev(() => {
    moon.act('photo');
  });
  await go(0.3);
  await ok('postcard over a panel', s => /postcard/.test(s.head));
  await click('#close');
  await settle(0.5);
  await ok('closing it brings you back', s => s.m === 'walk' && !s.open);
  await ev(() => {
    moon.act('about');
  });
  await settle(0.2);
  await click('#close');
  await go(0.2);
  await ev(() => {
    moon.act('goout');
  });
  await settle(1);
  await ok('close and go outside at once', s => s.area === 'out' && s.m === 'walk');
  await ev(() => {
    moon.act('mail');
  });
  await settle(0.2);
  await ok('mail outside', s => s.head === 'Say hi');
  await ev(() => {
    document.querySelector('#msg').value = 'Hello Moon';
    document.querySelector('#mailf').requestSubmit();
  });
  for (let i = 0; i < 4; i++) await settle(0.5);
  await ok('after the rocket', s => s.open);
  console.log('text', await ev(() => moon.ui.body.textContent.slice(0, 220)));
  await click('#close');
  await settle(0.5);
  await ok('back on the ground', s => s.m === 'walk' && s.area === 'out');
  await ev(() => {
    moon.act('goin');
  });
  await settle(1);
  await ok('inside again', s => s.area === 'room' && s.m === 'walk');
  console.log(out.join('\n'));
  console.log('problems', t.bad.length, t.bad.join('|').slice(0, 300));
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
