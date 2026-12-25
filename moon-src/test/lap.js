// do words, buttons and sticks lie on each other? every mode, many window sizes. node lap.js 0..8
const { open } = require('./t.js');
const SZ = [
  [1200, 609],
  [1024, 600],
  [1366, 650],
  [1440, 810],
  [1920, 1000],
  [1100, 800],
  [820, 1100],
  [900, 560],
  [390, 780],
  [360, 640],
  [844, 390],
  [700, 500],
  [1280, 640],
  [1200, 440],
  [1020, 700],
  [667, 375],
  [932, 430],
  [1180, 820],
];
const part = +(process.argv[2] || 0);
(async () => {
  let bad = 0;
  for (const [w, h] of SZ.filter((_, i) => i % 9 === part)) {
    const phone = w < 500 || (h < 450 && w < 1000) || w === 1180,
      t = await open({ w, h, store: { been: 1, went: 1, met: 1 }, ctx: phone ? { hasTouch: true, isMobile: true } : {} }),
      { ev, go, idle } = t;
    const look = async (n, opt = {}) => {
      await t.p.waitForTimeout(850);
      const r = await ev(() => {
        const W = innerWidth,
          H = innerHeight,
          vis = e => {
            let o = 1;
            for (let z = e; z; z = z.parentElement) {
              const c = getComputedStyle(z);
              if (c.display === 'none' || c.visibility === 'hidden') return false;
              o *= +c.opacity;
            }
            return o > 0.05;
          },
          words = e => {
            const g = document.createRange();
            g.selectNodeContents(e);
            return [...g.getClientRects()].filter(b => b.width > 2 && b.height > 2).map(b => [b.left, b.top, b.right, b.bottom]);
          },
          box = e => {
            const b = e.getBoundingClientRect();
            return b.width > 2 && b.height > 2 ? [[b.left, b.top, b.right, b.bottom]] : [];
          };
        const L = {};
        const add = (n, s, f) => {
          for (const e of document.querySelectorAll(s)) if (vis(e) && (f === box || e.textContent.trim())) (L[n] ||= []).push(...f(e));
        };
        add('say', '#say', words);
        add('hint', '#hint', e => (e.textContent.trim() ? box(e) : []));
        add('bar', '#bar .pill', box);
        add('name', '#who', words);
        add('nav', '#nav button', box);
        add('meter', '#meter', words);
        add('stick', '#stick', box);
        add('hop', '#hop', box);
        add('power', '#power', box);
        add('hero', '#hero', words);
        add('pets', '#pets .pet', box);
        add('panel', '#panel[open]', box);
        const out = [],
          ks = Object.keys(L),
          hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2;
        for (let i = 0; i < ks.length; i++)
          for (let j = i + 1; j < ks.length; j++) if (L[ks[i]].some(a => L[ks[j]].some(b => hit(a, b)))) out.push(ks[i] + '+' + ks[j]);
        for (const k of ks)
          for (const b of L[k])
            if (b[0] < -1 || b[2] > W + 1 || b[1] < -1 || b[3] > H + 1) {
              out.push(k + ' leaves the screen');
              break;
            }
        return out;
      });
      const rest = r.filter(x => !(opt.ok || []).includes(x));
      if (rest.length) {
        bad++;
        console.log('WRONG', w + 'x' + h, n, rest.join(', '));
        if (process.argv[3]) await t.pic(`lap-${w}-${n}`, 2);
      }
    };
    await go(0.4);
    await look('home');
    await ev(() => {
      moon.ui.say('Slow here? "Plain version" at the top has everything too.', 30);
    });
    await look('home-say');
    await ev(() => {
      moon.act('about');
    });
    await go(0.5);
    await idle();
    await ev(() => {
      moon.ui.say('Slow here? "Plain version" at the top has everything too.', 30);
    });
    await look('home-panel', { ok: w <= 860 || h <= 480 ? ['hint+panel', 'bar+panel', 'stick+panel', 'hop+panel', 'name+panel', 'nav+panel', 'pets+panel'] : [] });
    await ev(() => {
      moon.ui.close();
      moon.ui.say('', 0.01);
    });
    await go(0.4);
    await idle();
    await ev(() => {
      moon.place('porch');
    });
    await go(0.2);
    await idle();
    await go(0.5);
    await ev(() => {
      moon.ui.say('One sixth of your weight. Try a jump.', 30);
      moon.ui.meter('2563 ms', 'to the Earth and back, at the speed of light');
    });
    await look('porch');
    await ev(() => {
      moon.ui.meter();
    });
    for (const p of ['chair', 'scope', 'rover', 'golf', 'helm']) {
      await ev(p => {
        moon.place(p);
      }, p);
      await go(0.2);
      await idle();
      await go(0.6);
      const has = await ev(() => document.getElementById('say').textContent);
      if (!has)
        await ev(() => {
          moon.ui.say('Somebody has to be the first one to plant something.', 30);
        });
      await look(p);
      if (p === 'golf') {
        await ev(() => {
          moon.space(true);
        });
        await go(0.5);
        await look('golf-swing');
        await ev(() => {
          moon.space(false);
        });
        await go(2.2);
        await look('golf-fly');
        await go(12);
      }
      if (p === 'chair') {
        await ev(() => {
          moon.act('draw');
        });
        await go(0.3);
        await look('draw');
      }
      await ev(() => {
        moon.act('about');
      });
      await go(0.5);
      await look(p + '-panel', {
        ok: ['say+panel', 'hint+panel', 'bar+panel', 'stick+panel', 'hop+panel', 'meter+panel', 'name+panel', 'nav+panel', 'power+panel'],
      });
      await ev(() => {
        moon.ui.close();
      });
      await go(0.3);
    }
    await t.b.close();
    console.log('done ', w + 'x' + h);
  }
  console.log('wrong', bad);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 900));
  process.exit(1);
});
