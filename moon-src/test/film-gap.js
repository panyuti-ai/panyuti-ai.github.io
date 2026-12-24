// is there room between the timer, the sentence and the signs during the small film? node film-gap.js w h [touch]
const { open } = require('./t.js');
(async () => {
  const w = +process.argv[2],
    h = +process.argv[3],
    touch = process.argv[4] === 'touch';
  const t = await open({ w, h, store: { been: 1, went: 1, met: 1 }, ctx: touch ? { hasTouch: true, isMobile: true } : {} }),
    { ev, go, pic, idle } = t;
  await ev(() => {
    moon.outside.helm.rock = 1e9;
  });
  await go(0.3);
  await ev(() => {
    moon.place('porch');
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await ev(() => {
    moon.act('wrongdoor');
  });
  let worst = 999,
    over = new Set(),
    n = 0,
    shot = 0;
  for (let i = 0; i < 46; i++) {
    await go(0.5);
    const r = await ev(() => {
      const box = e => {
          const g = document.createRange();
          g.selectNodeContents(e);
          const b = [...g.getClientRects()].filter(q => q.width > 2);
          return b.length
            ? [
                Math.min(...b.map(q => q.left)),
                Math.min(...b.map(q => q.top)),
                Math.max(...b.map(q => q.right)),
                Math.max(...b.map(q => q.bottom)),
              ]
            : null;
        },
        m = document.getElementById('meter'),
        s = document.getElementById('say'),
        M = m.textContent.trim() ? box(m) : null,
        S = s.textContent.trim() && +getComputedStyle(s).opacity > 0.2 ? box(s) : null,
        T = [...document.querySelectorAll('.tag')]
          .filter(q => q.style.visibility === 'visible' && !q.classList.contains('dot') && +getComputedStyle(q).opacity > 0.2)
          .map(q => [q.textContent.slice(0, 15), q.getBoundingClientRect()])
          .map(([a, q]) => [a, q.left, q.top, q.right, q.bottom]);
      const hit = (a, b) => a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
      return {
        gap: M && S ? S[1] - M[3] : null,
        over: T.filter(q => hit(S, q.slice(1)) || hit(M, q.slice(1))).map(q => q[0]),
        out: T.filter(q => q[1] < 0 || q[3] > innerWidth).map(q => q[0]),
        film: document.getElementById('world').classList.contains('film'),
        okk: /with my fix/.test(m.textContent),
      };
    });
    if (!r.film) continue;
    n++;
    if (r.gap !== null) worst = Math.min(worst, r.gap);
    r.over.forEach(q => over.add(q));
    r.out.forEach(q => over.add('outside ' + q));
    if (r.okk && !shot) {
      shot = 1;
      await pic(`fg-${w}x${h}`);
    }
  }
  console.log(
    worst >= 4 && !over.size && n > 20 ? 'ok   ' : 'WRONG',
    `${w}x${h}`,
    'smallest gap',
    Math.round(worst),
    'signs under words',
    [...over].join(',') || '-',
    'looks',
    n,
  );
  await t.b.close();
})();
