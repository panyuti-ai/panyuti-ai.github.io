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
  for (const [k, want] of [
    ['porch', s => s.area === 'out' && s.m === 'walk'],
    ['chair', s => s.m === 'star'],
    ['desk', s => s.area === 'room' && s.m === 'walk'],
    ['golf', s => s.m === 'golf'],
    ['rover', s => s.m === 'drive'],
    ['garden', s => s.area === 'room' && s.z > 2],
    ['duck', s => s.area === 'out' && s.x < -25],
  ]) {
    await ev(() => moon.act('places'));
    await settle(0.3);
    await click(`#body [data-arg="${k}"]`);
    await settle();
    await ok('places, ' + k, s => want(s) && !s.open);
    if (['golf', 'rover', 'chair'].includes(k)) {
      await ev(() => moon.act('quit'));
      await settle(0.3);
    }
  }
  console.log(out.join('\n'));
  console.log('problems', t.bad.length, t.bad.join('|').slice(0, 300));
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
