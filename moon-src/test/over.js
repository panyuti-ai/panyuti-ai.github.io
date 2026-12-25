// in the first picture after coming in, no label may lie on the big words. many window sizes.   node test/over.js 0, or 1
const { open } = require('./t.js');
(async () => {
  let bad = 0;
  for (const [w, h] of [
    [1200, 609],
    [1440, 810],
    [1024, 700],
    [1920, 1000],
    [820, 1100],
    [390, 780],
    [700, 500],
  ].filter((_, i) => i % 2 === +process.argv[2])) {
    const t = await open({ w, h, ctx: w < 500 ? { hasTouch: true, isMobile: true } : {}, settle: 0 });
    await t.ev(() => {
      moon.step(1 / 60);
    });
    const r = await t.ev(() => {
      const R = e => {
          const b = e.getBoundingClientRect();
          return [b.left, b.top, b.right, b.bottom];
        },
        hero = R(document.getElementById('hero')),
        out = [];
      for (const b of document.querySelectorAll('#tags .tag')) {
        if (b.style.visibility === 'hidden' || b.classList.contains('dot')) continue;
        const q = R(b.firstElementChild);
        if (q[0] < hero[2] && q[2] > hero[0] && q[1] < hero[3] && q[3] > hero[1]) out.push(b.textContent);
      }
      return { out, hero: hero.map(Math.round), quiet: document.getElementById('world').classList.contains('quiet') };
    });
    if (r.out.length) bad++;
    console.log(r.out.length ? 'WRONG' : 'ok   ', w + 'x' + h, JSON.stringify(r));
    await t.b.close();
  }
  console.log('wrong', bad);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
