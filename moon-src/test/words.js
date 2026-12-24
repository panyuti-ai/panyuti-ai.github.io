// typed words must not press the keys on the way
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, p } = t,
    W = ms => p.waitForTimeout(ms),
    out = [];
  await ev(() => {
    moon.place('porch');
  });
  await idle();
  await go(0.6);
  const type = async (w, d = 60) => {
      for (const c of w) {
        await p.keyboard.press(c);
        await W(d);
      }
    },
    st = () =>
      ev(() => ({
        panel: moon.ui.isOpen ? moon.ui.head.textContent : '',
        shot: moon.w.classList.contains('shot'),
        say: moon.ui.sayEl.textContent,
        snd: moon.snd.on,
        party: moon.outside.partyT || 0,
        snow: moon.outside.snowT || 0,
        cheese: moon.sc.S.cheese.value,
      }));
  const say = async (n, f) => {
    const s = await st();
    out.push((f(s) ? 'ok   ' : 'WRONG ') + n + (f(s) ? '' : ' ' + JSON.stringify(s)));
  };
  await type('party');
  await go(0.4);
  await W(600);
  await say('party: fireworks, no postcard', s => s.party > 0 && !s.panel && !s.shot);
  await type('cheese');
  await go(3);
  await W(600);
  await say('cheese: yellow ground, page not hidden', s => s.cheese > 0.9 && !s.shot && !s.panel);
  await type('cheese');
  await go(3);
  await say('cheese again: stone', s => s.cheese < 0.1);
  await type('snow');
  await go(0.3);
  await say('snow', s => s.snow > 0 && !s.snd);
  await type('hello');
  await go(0.3);
  await W(600);
  await say('hello: not hidden', s => !s.shot);
  await ev(() => {
    moon.outside.snowT = 0;
  });
  await type('taiwan');
  await go(0.6);
  await say('taiwan', s => /over there/.test(s.say) && !s.shot);
  await type('duck');
  await go(0.4);
  await say('duck', s => /rain/.test(s.say));
  await type('sudo');
  await go(0.2);
  await say('sudo', s => /No boss/.test(s.say));
  await type('why');
  await W(600);
  await go(0.2);
  await say('why: not hidden', s => !s.shot);
  await p.keyboard.press('h');
  await W(200);
  await say('h waits a moment', s => !s.shot);
  await W(500);
  await say('h hides everything', s => s.shot);
  await p.keyboard.press('h');
  await W(600);
  await say('h shows it again', s => !s.shot);
  await p.keyboard.press('p');
  await W(600);
  await go(0.3);
  await say('p: postcard', s => /postcard/.test(s.panel));
  await p.keyboard.press('Escape');
  await go(0.6);
  await say('Escape closes it', s => !s.panel);
  await p.keyboard.press('s');
  await p.keyboard.press('n');
  await W(600);
  await say('s then n: sound', s => s.snd);
  await p.keyboard.press('n');
  await W(50);
  await say('n: sound off at once', s => !s.snd);
  await type('help');
  await W(100);
  await ev(() => {});
  await idle();
  await go(1.5);
  await say('help panel', s => /How to move/.test(s.panel) && !s.shot);
  await p.keyboard.press('Escape');
  await idle();
  await go(1);
  await p.keyboard.press('m');
  await idle();
  await go(1.5);
  await say('m: places', s => /Places/.test(s.panel));
  await p.keyboard.press('m');
  await idle();
  await go(1.2);
  await say('m again closes', s => !s.panel);
  await p.keyboard.press('3');
  await idle();
  await go(1);
  const q = await ev(() => {
    const l = moon.sc.lampAt[2],
      e = moon.P.eye;
    return Math.hypot(l.x - e.x, l.z - e.z);
  });
  out.push(q < 4 ? 'ok   3: third lamp' : 'WRONG 3: ' + q);
  await p.keyboard.press('g');
  await go(0.1);
  await say('g: gravity of the Earth', s => /Earth/.test(s.say));
  console.log(out.join('\n'));
  console.log('problems', t.bad.length, t.bad.join('|').slice(0, 300));
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
