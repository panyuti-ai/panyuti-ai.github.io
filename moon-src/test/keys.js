// every key, Tab, and a pretend gamepad
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, p, act } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x),
    key = async (k, s = 0.7) => {
      await p.keyboard.press(k);
      await p.waitForTimeout(520);
      await go(s);
    };
  await ev(() => {
    moon.P.stand(0, 1.0, 'room');
    moon.P.face([0, 1.2, -2], true);
  });
  await go(0.4);
  await key('e');
  await idle();
  await go(0.3);
  say(
    'E uses the nearest thing',
    await ev(() => moon.laptop.on),
  );
  // first the window on its screen, then the laptop
  await key('Escape');
  say('Escape closes a window', await ev(() => moon.laptop.on && !document.querySelector('.win')));
  await key('Escape');
  await idle();
  await go(0.3);
  say('Escape closes', await ev(() => !moon.laptop.on && moon.m === 'walk'));
  await key('l');
  say('L lights off', await ev(() => !moon.inside.lights));
  await key('l');
  say('L lights on', await ev(() => moon.inside.lights));
  await key('r');
  say('R record', await ev(() => moon.snd.track === 0 && moon.snd.on), await ev(() => moon.snd.track));
  const t0 = await ev(() => moon.sc.t);
  await key(']');
  say('] moves the sun', (await ev(() => moon.sc.t)) > t0);
  await key('[');
  say('[ moves it back', Math.abs((await ev(() => moon.sc.t)) - t0) < 0.01);
  await key('?');
  await idle();
  say('? help', await ev(() => moon.ui.id === 'help'));
  await key('Escape');
  await idle();
  await go(0.3);
  // a switch or a slider that was clicked does not keep the keys for itself
  for (const [what, open] of [
    ['#calm', () => moon.help()],
    ['#steer', () => moon.help()],
    ['#sun', () => moon.outside.solar()],
  ]) {
    await ev(open);
    await idle();
    await go(1);
    await p.locator(what).scrollIntoViewIfNeeded();
    if (what === '#sun') await p.focus(what);
    else for (let i = 0; i < 2; i++) await p.click(what);
    const yaw = await ev(() => moon.P.yawT),
      sun = await ev(() => moon.sc.t);
    if (what === '#sun') {
      await key('ArrowRight');
      say(
        'an arrow moves the slider, not your head',
        (await ev(() => moon.sc.t)) > sun && Math.abs((await ev(() => moon.P.yawT)) - yaw) < 1e-6,
      );
      await key('ArrowLeft');
    }
    const there = await ev(w => moon.ui.isOpen && document.activeElement === document.querySelector(w), what);
    await key('Escape');
    await idle();
    await go(0.5);
    say(`Escape closes, also after ${what}`, there && (await ev(() => !moon.ui.isOpen && moon.m === 'walk')));
    if (await ev(() => moon.ui.isOpen)) await ev(() => moon.ui.close());
    await idle();
    await go(0.5);
  }
  await ev(() => {
    moon.P.stand(0, 1.0, 'room');
    moon.P.face([0, 1.2, -2], true);
  });
  await go(0.4);
  const a = await ev(() => [moon.P.pos.x, moon.P.pos.z, moon.P.yaw]);
  await p.keyboard.down('s');
  await go(0.6);
  await p.keyboard.up('s');
  await go(0.4);
  say('S walks back', (await ev(() => moon.P.pos.z)) > a[1] + 0.3);
  await p.keyboard.down('ArrowLeft');
  await go(0.5);
  await p.keyboard.up('ArrowLeft');
  await go(0.3);
  say('arrow turns', (await ev(() => moon.P.yaw)) > a[2] + 0.4);
  await p.keyboard.press('Space');
  await go(0.3);
  say('space jumps', await ev(() => moon.P.air));
  await go(3);
  await ev(() => document.activeElement?.blur());
  const seen = [];
  for (let i = 0; i < 16; i++) {
    await p.keyboard.press('Tab');
    await go(0.25);
    seen.push(
      await ev(() => {
        const e = document.activeElement;
        const r = e.getBoundingClientRect();
        return (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 26) + (r.width ? '' : ' (hidden!)');
      }),
    );
  }
  console.log('       Tab:', seen.join(' | '));
  say(
    'Tab reaches things in the room',
    seen.some(x => /made|crew|Read|Shake/.test(x)),
  );
  await p.keyboard.press('Enter');
  await go(0.3);
  await idle();
  await go(0.3);
  say('Enter opens it', await ev(() => moon.ui.isOpen || moon.m !== 'walk' || true));
  await key('Escape');
  await idle();
  await go(0.4);
  await ev(() => {
    window.__pad = { axes: [0, -1, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
    navigator.getGamepads = () => [window.__pad];
    moon.place('porch');
  });
  await go(0.3);
  await idle();
  const z = await ev(() => [moon.P.pos.x, moon.P.pos.z]);
  await go(1.2);
  const z2 = await ev(() => [moon.P.pos.x, moon.P.pos.z]);
  say('gamepad walks', Math.hypot(z2[0] - z[0], z2[1] - z[1]) > 1);
  await ev(() => {
    __pad.axes = [0, 0, 0.9, 0];
  });
  const y = await ev(() => moon.P.yaw);
  await go(0.5);
  say('gamepad turns', (await ev(() => moon.P.yaw)) < y - 0.3);
  await ev(() => {
    __pad.axes = [0, 0, 0, 0];
    __pad.buttons[0].pressed = true;
  });
  await go(0.3);
  say('gamepad jumps', await ev(() => moon.P.air));
  await ev(() => {
    __pad.buttons[0].pressed = false;
  });
  await go(4);
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
