const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 390, h: 780, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } });
  await t.ev(() => {
    moon.act('about');
  });
  await t.go(0.2);
  await t.idle();
  await t.go(0.5);
  const r = await t.ev(() => {
    const u = s => {
        const e = document.querySelector(s);
        return e ? getComputedStyle(e).userSelect : 'missing';
      },
      g = getSelection();
    g.selectAllChildren(document.querySelector('#body p'));
    return { stick: u('#stick'), hop: u('#hop'), name: u('#who'), canvas: u('#c'), panel: u('#panel'), text: g.toString().length };
  });
  const ok = r.stick === 'none' && r.hop === 'none' && r.canvas === 'none' && r.panel === 'text' && r.text > 20;
  console.log(ok ? 'ok   ' : 'WRONG', JSON.stringify(r));
  await t.b.close();
  process.exit(ok ? 0 : 1);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 400));
  process.exit(1);
});
