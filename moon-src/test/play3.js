// the list, help, the duck to the end, hammer with air, a party seen from the room
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1, done: { sit: 'Ten seconds of nothing', jump: '3.31 m' }, secret: ['roof'] } });
  const { ev, go, idle, pic, p } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  await ev(() => {
    moon.todo();
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await pic('ha', 6);
  say('list', await ev(() => moon.ui.body.querySelectorAll('li').length === 13));
  await ev(() => moon.ui.close());
  await idle();
  await go(0.3);
  await ev(() => {
    moon.help();
  });
  await go(0.2);
  await idle();
  await pic('hb', 1);
  await ev(() => moon.ui.close());
  await idle();
  await go(0.3);
  await ev(() => {
    moon.outside.party();
  });
  await go(3.4);
  for (let i = 0; i < 40; i++) {
    await go(0.1);
    await ev(() => {
      moon.sc.S.time.value = moon.time;
    });
  }
  await pic('hc', 2);
  await go(1.2);
  await pic('hd', 2);
  await ev(() => {
    moon.place('duck');
  });
  await go(0.2);
  await idle();
  await go(0.5);
  await ev(() => {
    moon.spots.find(s => s.id === 'duck').act();
  });
  await go(0.2);
  await idle();
  await go(0.4);
  await pic('he', 4);
  for (let i = 0; i < 4; i++) {
    const q = await ev(() => moon.ui.head.querySelector('h2').textContent);
    console.log('       duck', q);
    await p.fill('#dt', 'I think it is fine.');
    await ev(() => {
      document.querySelector('#df').requestSubmit();
    });
    await go(0.3);
  }
  say('duck answers', await ev(() => moon.ui.head.querySelector('h2').textContent === 'Quack.'));
  say('secret', await ev(() => moon.secrets.includes('duck')));
  await ev(() => moon.ui.close());
  await idle();
  await go(0.3);
  await ev(() => {
    moon.place('stand');
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await ev(() => {
    moon.spots.find(s => s.id === 'stand').act();
  });
  await go(0.2);
  await idle();
  await go(0.3);
  for (const a of ['', 'air']) {
    await ev(a => {
      moon.act('fall', a);
    }, a);
    await go(9);
    console.log('      ', await ev(() => document.querySelector('#fo').textContent));
  }
  say('on the list', await ev(() => !!moon.doneList.drop));
  await pic('hf', 3);
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
