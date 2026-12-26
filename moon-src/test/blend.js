// the small things that were made in Blender: all are there, the light fits them, and the record player plays.  node blend.js
const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 900, h: 600, store: { went: 1, met: 1 } }),
    { ev, go } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  const all = await ev(() => {
    const o = {};
    moon.sc.house.group.traverse(m => {
      const u = m.material?.uniforms;
      if (!u?.map || !m.geometry.index) return;
      const p = u.map.value?.image;
      if (u.high || m.material.defines?.LEAF)
        (o[u.high ? 'painted' : 'leaves'] ??= []).push([m.geometry.attributes.position.count, p?.width, u.high?.value?.image?.width]);
    });
    return o;
  });
  const points = l => l.reduce((s, q) => s + q[0], 0);
  say('painted things are drawn', points(all.painted || []) > 80000, JSON.stringify(all.painted));
  say('leaves are drawn', points(all.leaves || []) > 30000, JSON.stringify(all.leaves));
  say('and their pictures are there', all.painted.every(q => q[1] > 1000 && q[2] > 700) && all.leaves.every(q => q[1] > 1000));
  // the needle: beside the record when it is quiet, on the record when it plays
  await ev(() => {
    moon.P.stand(0.47, 3.1, 'room');
    moon.P.face([0.55, 0.7, 4.05], true);
  });
  await go(0.5);
  const needle = () =>
    ev(() => {
      const h = moon.sc.house,
        c = h.w.pivot.disc,
        o = [];
      h.parts.arm.traverse(m => {
        const p = m.geometry?.attributes.position;
        if (!p) return;
        m.updateWorldMatrix(true, false);
        const e = m.matrixWorld.elements;
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
          o.push([0, 1, 2].map(k => e[k] * x + e[k + 4] * y + e[k + 8] * z + e[k + 12]));
        }
      });
      o.sort((a, b) => a[1] - b[1]);
      const q = o[0];
      return q && { off: Math.hypot(q[0] - c[0], q[2] - c[2]), high: q[1] - c[1] };
    });
  const quiet = await needle();
  await ev(() => moon.spots.find(s => s.id === 'record').act());
  await go(4);
  const plays = await needle();
  console.log(JSON.stringify({ quiet, plays }));
  say('quiet: the needle is beside the record', quiet?.off > 0.152, quiet?.off);
  say('it plays: the needle is on the record, not on its label', plays?.off < 0.148 && plays?.off > 0.055, plays?.off);
  await ev(() => shoot(2));
  say('nothing broke', !t.bad.length, t.bad.join(' | '));
  await t.b.close();
})();
