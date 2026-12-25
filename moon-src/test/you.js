// You: the shadow of your suit on the ground, boots that stay where they stand, sitting in the rover and on the swing, and your picture in
// the golden visor of the helmet in the room.   node test/you.js shadow | steps | jump | rover | golf | sit | film | visor | gone
const { open } = require('./t.js'),
  part = process.argv[2] || 'shadow',
  fail = [],
  ok = (name, yes, more = '') => {
    if (!yes) fail.push(name);
    console.log(yes ? 'ok   ' : 'WRONG', name, more);
  };
// inside the page: a picture with and without you, and where they differ
const TOOLS = () => {
  window.hide = on => {
    if (!moon.you) return;
    moon.you.hide = on;
    moon.you.step(moon.P, 1e-4, moon.body());
  };
  // the last picture as numbers, lines from the top
  window.dots = () => {
    const g = moon.sc.r.getContext(),
      w = g.drawingBufferWidth,
      h = g.drawingBufferHeight,
      b = new Uint8Array(w * h * 4);
    shoot(1);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, b);
    return { w, h, at: (x, y) => ((h - 1 - y) * w + x) * 4, b };
  };
  // the same moment twice. gives the places that change by more than `least`
  window.differ = (least = 14) => {
    const t = moon.sc.S.time;
    hide(true);
    dots();
    const a = dots();
    hide(false);
    dots();
    const b = dots(),
      l = [];
    for (let y = 0; y < a.h; y++)
      for (let x = 0; x < a.w; x++) {
        const i = a.at(x, y),
          d = Math.abs(a.b[i] - b.b[i]) + Math.abs(a.b[i + 1] - b.b[i + 1]) + Math.abs(a.b[i + 2] - b.b[i + 2]);
        if (d > least) l.push([x, y, d]);
      }
    return { l, w: a.w, h: a.h, t };
  };
  window.fine = () => {
    const y = moon.you;
    return !!y && y.bone.every(m => m.elements.every(Number.isFinite)) && y.p.every(p => p.toArray().every(Number.isFinite));
  };
  // your eyes and the head of the suit belong together
  window.headOff = () => {
    const y = moon.you,
      m = y.bone[y.id.head],
      v = moon.P.eye.clone().set(0, 1.678, -0.03).applyMatrix4(m);
    return v.distanceTo(moon.P.eye);
  };
};
(async () => {
  const start = async (o = {}) => {
    const t = await open({ w: 640, h: 400, ...o, store: { went: 1, met: 1, stroked: 1, helm: 1, ...o.store } });
    await t.ev(TOOLS);
    t.wrong = () => t.bad.filter(b => !/KHR_parallel/.test(b));
    t.out = (x = 1.5, z = -9, yaw = 0) =>
      t.ev(
        ([x, z, yaw]) => {
          moon.P.stand(x, z, 'out');
          moon.P.yaw = moon.P.yawT = yaw;
          moon.noAir?.();
        },
        [x, z, yaw],
      );
    return t;
  };
  // how you are there when you do not walk
  const seat = t => ({
    look: () =>
      t.ev(() => {
        const y = moon.you,
          P = moon.P;
        return {
          m: moon.m,
          on: y.on,
          dark: y.dark.visible,
          fine: fine(),
          head: headOff(),
          legs: y.legs.map((l, j) => y.p[l.c].distanceTo(y.boots[j].a)),
          arms: y.arms.map((l, j) => y.p[l.c].distanceTo(y.palm[j])),
          eye: P.eye.toArray(),
          head2: P.eye.clone().set(0, 1.678, -0.03).applyMatrix4(y.bone[y.id.head]).toArray(),
        };
      }),
    say: q => `${q.m}, head ${q.head.toFixed(2)}, legs ${q.legs.map(l => l.toFixed(2))}, hands ${q.arms.map(l => l.toFixed(2))}`,
  });
  const P = {
    // ---- the shadow on the ground, looked at from above: it has the size and the parts of a suit
    async shadow() {
      const t = await start();
      ok('the suit is there', await t.ev(() => !!moon.you));
      await t.out(2, -9, Math.PI / 2);
      await t.go(1.2);
      const q = await t.ev(() => {
        const { sc, P } = moon,
          c = sc.cam,
          el = sc.S.sunD.value,
          far = 1 / Math.tan(Math.asin(el.y)),
          keep = P.look;
        // a camera above the middle of the shadow, but not so high that it leaves the sharp part of the shadows
        P.look = () => {
          c.position.set(P.pos.x - el.x * far * 0.95, P.pos.y + 8.5, P.pos.z - el.z * far * 0.95);
          c.rotation.set(-Math.PI / 2, 0, 0);
          c.fov = 72;
          c.updateProjectionMatrix();
          c.updateMatrixWorld();
        };
        P.look();
        const d = differ(22),
          m = (17 * Math.tan((36 * Math.PI) / 180)) / d.h, // metres in one dot
          s = d.l.map(([x, y]) => {
            const X = (x - d.w / 2) * m - el.x * far * 0.95,
              Z = (y - d.h / 2) * m - el.z * far * 0.95,
              n = Math.hypot(el.x, el.z),
              u = -(X * el.x + Z * el.z) / n / (Math.sqrt(1 - el.y ** 2) / el.y); // so high is the part of you that makes this dot dark
            return [u, (X * el.z - Z * el.x) / n];
          });
        P.look = keep;
        const row = (a, b) => s.filter(([u]) => u > a && u < b).map(q => q[1]),
          wide = l => (l.length ? Math.max(...l) - Math.min(...l) : 0),
          area = (d.l.length * m * m) / (Math.sqrt(1 - el.y ** 2) / el.y),
          // the widest free place between two dark dots, at this height
          gap = l => l.sort((a, b) => a - b).reduce((g, v, i) => Math.max(g, i ? v - l[i - 1] : 0), 0);
        return {
          n: d.l.length,
          m,
          area,
          top: Math.max(...s.map(q => q[0])),
          low: Math.min(...s.map(q => q[0])),
          chest: wide(row(1.0, 1.25)),
          head: wide(row(1.5, 1.6)),
          shin: wide(row(0.2, 0.4)),
          between: Math.min(...[0.15, 0.2, 0.25, 0.3, 0.35].map(u => gap(row(u, u + 0.03)))),
        };
      });
      const f = v =>
        Object.entries(v)
          .map(([k, x]) => `${k} ${x.toFixed(2)}`)
          .join(', ');
      ok('there is a shadow', q.n > 300, f(q));
      ok('it is as high as you', q.top > 1.62 && q.top < 2.2 && Math.abs(q.low) < 0.2);
      ok('it is as broad as somebody with a backpack', q.area > 0.55 && q.area < 1.25 && q.chest > 0.45 && q.chest < 1.1);
      ok('the head is narrower than the chest, the legs too', q.head < q.chest * 0.85 && q.shin < q.chest);
      ok('it has two legs, and not one pillar', q.between > 0.045);
      ok('none of it inside the house', await t.ev(() => (moon.P.stand(0, 2.2, 'room'), moon.step(1 / 60), !moon.you.dark.visible)));
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- walking in all directions: a boot that stands does not slide, and it stands where the print is
    async steps() {
      const t = await start();
      await t.out(2, -9, 0.3);
      await t.go(0.6);
      for (const [name, keys, run] of [
        ['forward', ['f'], 0],
        ['running', ['f'], 1],
        ['to the side', ['r'], 0],
        ['backwards', ['b'], 0],
        ['forward and left', ['f', 'l'], 0],
        ['turning on the spot', ['tl'], 0],
      ]) {
        const q = await t.ev(
          async ([keys, run]) => {
            const { P, you: y, sc } = moon,
              was = y.boots.map(() => null),
              n = [0, 0],
              o = { slide: 0, print: 0, prints: 0, deep: 0, off: 0, short: 0, both: 0, fine: true };
            P.stand(2, -9, 'out');
            for (const k of keys) P.keys[k] = 1;
            P.keys.run = run;
            for (let i = 0; i < 480; i++) {
              const before = sc.prints.log.length,
                last = sc.prints.log.at(-1);
              moon.step(1 / 60);
              const new1 = sc.prints.log.at(-1),
                fresh = new1 !== last || sc.prints.log.length !== before;
              y.boots.forEach((b, j) => {
                const h = b.a.y - 0.139 - P.floor(b.a.x, b.a.z, P.pos.y);
                if (i > 90) o.deep = Math.max(o.deep, -h);
                if (b.down && was[j]) o.slide = Math.max(o.slide, Math.hypot(b.at.x - was[j][0], b.at.z - was[j][1]));
                if (b.down && !was[j]) n[j]++;
                was[j] = b.down ? [b.at.x, b.at.z] : null;
              });
              if (fresh && i > 90) {
                o.prints++;
                o.print = Math.max(o.print, Math.min(...y.boots.map(b => Math.hypot(b.a.x - new1[0], b.a.z - new1[1]))));
              }
              // are the knees between hip and boot, and does the leg reach the boot?
              y.legs.forEach((l, j) => (o.short = Math.max(o.short, y.p[l.c].distanceTo(y.boots[j].a))));
              o.off = Math.max(o.off, headOff());
              o.fine &&= fine();
              if (i % 20 === 0) await new Promise(r => setTimeout(r));
            }
            P.keys = {};
            return { ...o, n };
          },
          [keys, run],
        );
        const say = Object.entries(q)
          .map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(3) : v}`)
          .join(', ');
        ok(`${name}: both boots step`, Math.min(...q.n) > 1 && Math.abs(q.n[0] - q.n[1]) < 3, say);
        ok(`${name}: a standing boot does not slide`, q.slide < 0.002);
        ok(`${name}: no boot in the ground`, q.deep < 0.05);
        if (q.prints > 2) ok(`${name}: the prints are under the boots`, q.print < 0.3);
        ok(`${name}: head and legs hold together`, q.off < 0.12 && q.short < 0.2 && q.fine);
      }
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- a high jump, a jump while running, two in a row
    async jump() {
      const t = await start();
      await t.out(2, -9, 0.3);
      for (const [name, keys, again] of [
        ['on the spot', [], 0],
        ['while running', ['f', 'run'], 0],
        ['two in a row', [], 1],
      ]) {
        const q = await t.ev(
          async ([keys, again]) => {
            const { P, you: y } = moon,
              o = { up: 0, off: 0, step: 0, sp: 0, fine: true, land: 0 };
            P.stand(2, -9, 'out');
            for (const k of keys) P.keys[k] = 1;
            for (let i = 0; i < 90; i++) moon.step(1 / 60);
            let was = null,
              left = again;
            P.jump(true);
            for (let i = 0; i < 420; i++) {
              if (left && P.air && P.vel.y < -1) (P.jump(true), left--);
              moon.step(1 / 60);
              const a = y.boots.map(b => b.a.clone().sub(P.pos));
              if (was) o.step = Math.max(o.step, ...a.map((v, j) => v.distanceTo(was[j])));
              o.sp = Math.max(o.sp, Math.hypot(P.vel.x, P.vel.z));
              was = a;
              o.up = Math.max(o.up, Math.min(...y.boots.map(b => b.a.y - P.floor(b.a.x, b.a.z, 9))));
              o.off = Math.max(o.off, headOff());
              o.fine &&= fine();
              if (i % 20 === 0) await new Promise(r => setTimeout(r));
            }
            P.keys = {};
            for (let i = 0; i < 120; i++) moon.step(1 / 60);
            o.land = Math.max(...y.boots.map(b => Math.abs(b.a.y - 0.139 - P.floor(b.a.x, b.a.z, P.pos.y))));
            o.down = y.boots.every(b => b.down);
            return o;
          },
          [keys, again],
        );
        const say = Object.entries(q)
          .map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(3) : v}`)
          .join(', ');
        ok(`${name}: both boots leave the ground`, q.up > 1, say);
        // a leg that swings forward is about twice as fast as the body
        ok(`${name}: no sudden move`, q.step < Math.max(0.12, (q.sp * 2.1) / 60) && q.off < 0.12 && q.fine);
        ok(`${name}: and stand again afterwards`, q.land < 0.06 && q.down);
      }
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- where you do not walk. you sit in the rover
    async rover() {
      const t = await start(),
        { look, say } = seat(t);
      await t.out(2, -9, 0.3);
      await t.act('rover', 0.6);
      let q = await look();
      ok('in the rover', q.m === 'drive' && q.on && q.dark && q.fine && q.head < 0.1 && Math.max(...q.legs) < 0.06, say(q));
      await t.ev(() => {
        moon.P.keys.f = 1;
        moon.P.keys.l = 1;
      });
      await t.go(4);
      await t.ev(() => {
        moon.P.keys = {};
      });
      q = await look();
      ok('driving a bend', q.fine && q.head < 0.1 && Math.max(...q.legs) < 0.06, say(q));
      await t.ev(() => void moon.act('quit'));
      await t.idle();
      await t.go(1);
      q = await look();
      ok('on your own feet again', q.m === 'walk' && q.on && q.fine && q.head < 0.12, say(q));
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- at golf your eyes are down at the ball, and somebody has to swing the club: you, beside it
    async golf() {
      const t = await start(),
        { look, say } = seat(t);
      let q;
      await t.out(2, -9, 0.3);
      await t.ev(() => void moon.place('golf'));
      await t.idle();
      await t.go(1);
      q = await look();
      const far = Math.hypot(q.head2[0] - q.eye[0], q.head2[2] - q.eye[2]);
      ok(
        'at golf somebody stands beside the ball',
        q.m === 'golf' && q.on && q.fine && far > 0.9 && far < 2.2 && q.head2[1] - q.eye[1] > 0.7,
        `${say(q)}, ${far.toFixed(2)} m from the camera`,
      );
      await t.ev(() => void moon.space(true));
      await t.go(0.9);
      q = await look();
      ok('with the club up', q.fine);
      await t.ev(() => void moon.space(false));
      await t.go(1.2);
      q = await look();
      ok('and after the hit', q.fine && q.on);
      await t.ev(() => void moon.act('quit'));
      await t.idle();
      await t.go(1);
      q = await look();
      ok('walking after golf', q.m === 'walk' && q.on && q.fine && q.head < 0.12, say(q));
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- on the swing and in the hanging chair
    async sit() {
      const t = await start(),
        { look, say } = seat(t);
      await t.act('egg', 1.5);
      let q = await look();
      ok('in the hanging chair', q.m === 'egg' && q.on && !q.dark && q.fine && q.head < 0.1 && Math.max(...q.legs) < 0.06, say(q));
      await t.ev(() => void moon.act('up'));
      await t.idle();
      await t.go(1);
      q = await look();
      ok('up again', q.m === 'walk' && q.on && q.fine && q.head < 0.12, say(q));
      await t.ev(() => {
        const o = moon.outside.items.swing;
        o.k = 1;
        moon.P.stand(o.x + 1.2, o.z + 1.5, 'out');
        moon.noAir?.();
      });
      await t.go(0.5);
      await t.act('swing', 2);
      q = await look();
      ok('on the swing', q.m === 'swing' && q.on && q.dark && q.fine && q.head < 0.1 && Math.max(...q.legs, ...q.arms) < 0.06, say(q));
      await t.ev(() => void moon.space(true));
      await t.go(3);
      q = await look();
      ok('high up on the swing', q.fine && q.head < 0.1 && Math.max(...q.legs, ...q.arms) < 0.06, say(q));
      await t.ev(() => (moon.space(false), void moon.act('quit')));
      await t.idle();
      await t.go(3);
      q = await look();
      ok('back on the ground', q.m === 'walk' && q.on && q.fine && q.head < 0.12, say(q));
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- out through the airlock and back in: no bad numbers, no shadow of somebody who is not there
    async film() {
      const t = await start();
      for (const f of ['goOut', 'goIn']) {
        const q = await t.ev(async f => {
          const y = moon.you,
            o = { fine: true, off: 0, n: 0 };
          moon[f]();
          for (let i = 0; i < 900 && (i < 20 || moon.cine.busy); i++) {
            moon.step(1 / 30);
            for (let j = 0; j < 12; j++) await null;
            o.fine &&= fine();
            if (y.on) {
              o.n++;
              o.off = Math.max(o.off, headOff());
            }
            if (i % 20 === 0) await new Promise(r => setTimeout(r));
          }
          return o;
        }, f);
        ok(`${f}: no bad numbers`, q.fine && q.off < 0.15, JSON.stringify(q));
        await t.idle();
        await t.go(0.5);
      }
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- in front of the helmet: you see yourself, in the right place, smaller when you step back, and nobody when you look away
    async visor() {
      const t = await start({ w: 900, h: 700 });
      const look = (x, z, fov = 40) =>
        t.ev(
          async ([x, z, fov]) => {
            const { P, sc } = moon;
            P.stand(x, z, 'room');
            P.face([2.69, 1.555, 2.1], true);
            P.fov = P.fovT = fov;
            for (let i = 0; i < 40; i++) moon.step(1 / 30);
            P.fov = P.fovT = fov;
            P.look();
            sc.probeIn.now(sc.r, sc.scene);
            shoot(2);
            const c = P.eye.clone().set(2.69, 1.555, 2.1),
              e = P.eye.clone().sub(c).normalize().multiplyScalar(0.152).add(c).project(sc.cam),
              d = differ(16),
              xs = d.l.map(q => q[0]).sort((a, b) => a - b),
              ys = d.l.map(q => q[1]).sort((a, b) => a - b),
              at = k => l => l[Math.floor((l.length - 1) * k)] ?? 0;
            return {
              n: d.l.length,
              x: [at(0.01)(xs), at(0.5)(xs), at(0.99)(xs)],
              y: [at(0.01)(ys), at(0.5)(ys), at(0.99)(ys)],
              eye: [((e.x + 1) / 2) * d.w, ((1 - e.y) / 2) * d.h],
              far: P.eye.distanceTo(c),
            };
          },
          [x, z, fov],
        );
      const say = q => `${q.n} dots, x ${q.x}, y ${q.y}, your eyes ${q.eye.map(Math.round)}, ${q.far.toFixed(2)} m`;
      const a = await look(1.75, 2.25),
        b = await look(0.9, 2.45);
      ok('you see yourself in the visor', a.n > 600, say(a));
      ok('your helmet is where your eyes are', a.n && Math.abs(a.x[1] - a.eye[0]) < 26 && a.y[0] < a.eye[1] && a.y[1] > a.eye[1], '');
      ok('from further away you are smaller', b.n > 60 && b.y[2] - b.y[0] < (a.y[2] - a.y[0]) * 0.85, say(b));
      // nobody looks: nothing is drawn
      const n = await t.ev(async () => {
        const { P, visor: v } = moon;
        P.stand(1.75, 2.25, 'room');
        P.face([2.69, 1.555, 2.1], true);
        const count = () => {
          const k = v?.n || 0;
          for (let i = 0; i < 4; i++) (moon.step(1 / 60), shoot(1));
          return (v?.n || 0) - k;
        };
        const seen = count();
        P.face([-2.6, 1.5, 2.2], true);
        P.look();
        const away = count();
        P.stand(2, -9, 'out');
        const out = count();
        return [seen, away, out];
      });
      ok('it is only drawn while you look', n[0] === 4 && n[1] === 0 && n[2] === 0, String(n));
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    },
    // ---- the file does not arrive: everything else is there
    async gone() {
      const t = await start({ net: { lose: /suit\.bin/ } });
      ok('the Moon is there', await t.ev(() => moon.m === 'walk' && document.documentElement.className === 'moon'));
      ok('without your shadow', await t.ev(() => !moon.you));
      await t.go(0.5);
      await t.out(2, -9, 0.3);
      await t.go(1);
      await t.ev(() => shoot(2));
      ok('the animals are not lost with it', await t.ev(() => !!moon.pets));
      const bad = t.wrong().filter(b => !/did not arrive|ERR_|Failed to load/.test(b));
      ok('nothing broke', !bad.length, bad.join(' | '));
      await t.b.close();
    },
  };
  if (!P[part]) throw new Error('there is no part ' + part);
  await P[part]();
  console.log(fail.length ? `FAILED: ${fail.join('; ')}` : 'all fine');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack || e);
  process.exit(1);
});
