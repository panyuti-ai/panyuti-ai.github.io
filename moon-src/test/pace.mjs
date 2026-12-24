// tries the picture quality rule on made-up computers
import { Pace } from '../src/pace.js';
let bad = 0;
const rnd = (s => () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0), (s >>> 0) / 2 ** 32))(5);
// cost(res, seconds) in ms, sync: a picture waits for the next tick of the screen; cap: the browser gives at most 30 a second
const run = (cost, { secs = 180, hz = 60, cap = 0, start = {} } = {}) => {
  const p = new Pace(start),
    log = [];
  let t = 0,
    below = 0;
  while (t < secs) {
    let ms = Math.max(cost(p.res, t), 1000 / hz);
    if (cap) ms = Math.max(ms, 1000 / cap);
    const g = cap ? 1000 / cap : 1000 / hz;
    ms = Math.ceil(ms / g - 0.02) * g + (rnd() - 0.5) * 1.2;
    t += ms / 1000;
    if (p.res < 0.999) below += ms / 1000;
    if (p.add(ms)) log.push([+t.toFixed(1), +p.res.toFixed(2), p.level]);
  }
  return { p, log, below, late: log.filter(q => q[0] > secs - 90).length };
};
const say = (n, ok, r) => {
  if (!ok) bad++;
  console.log(
    ok ? 'ok   ' : 'WRONG',
    n.padEnd(46),
    'res',
    r.p.res.toFixed(2),
    'level',
    r.p.level,
    'limit',
    r.p.limit,
    'coarse for',
    r.below.toFixed(1) + 's',
    'changes',
    JSON.stringify(r.log.slice(0, 7)),
  );
};
let r;
r = run(() => 5);
say('fast computer', r.p.res === 1 && !r.log.length, r);
r = run(() => 4, { hz: 144 });
say('fast computer, 144 pictures', r.p.res === 1 && !r.log.length, r);
r = run(() => 9, { hz: 50 });
say('screen with 50 pictures', r.p.res === 1 && !r.log.length, r);
r = run(() => 6, { cap: 30 });
say('phone that saves power (30 a second)', r.p.res === 1 && r.below < 8 && r.late === 0, r);
r = run(() => 6, { cap: 30, start: { res: 1, limit: 38 } });
say('the same phone, next visit', r.p.res === 1 && !r.log.length, r);
r = run(() => 6, { cap: 30, start: { res: 0.5 } });
say('the same phone, wrongly remembered as slow', r.p.res === 1 && r.below < 75, r);
r = run((q, t) => (t < 12 ? 33 : 6));
say('page in a page: 30, then 60 after a click', r.p.res === 1 && r.p.limit === 23, r);
r = run(q => 8 + 40 * q * q);
say('weak graphics card', r.p.res < 0.73 && r.p.res >= 0.5 && r.late <= 1, r);
r = run(q => 9 + 9 * q * q, { hz: 60 });
say('just a little too slow', r.late <= 1, r);
r = run(q => 380 + 300 * q * q);
say('no graphics card at all', r.p.res === 0.5 && r.p.tired && r.log[0][0] < 6, r);
r = run(q => 120 + 200 * q * q);
say('very old computer', r.p.res === 0.5 && r.p.tired, r);
r = run(() => (rnd() < 0.12 ? 200 : 6));
say('fast, but it hiccups', r.p.res === 1 && !r.log.length, r);
r = run((q, t) => (t > 20 && t < 32 ? 60 : 6));
say('busy with something else for 12 seconds', r.p.res === 1 && r.below < 75, r);
r = run((q, t) => (Math.abs(t - 30) < 0.05 ? 5000 : 6));
say('another tab for a moment', r.p.res === 1 && !r.log.length, r);
r = run(q => 6, { start: { res: 0.5 } });
say('was slow last time, is fast now', r.p.res === 1 && r.below < 40, r);
r = run(() => 5, { start: { res: 'x', limit: 7 } });
say('nonsense in the memory', r.p.res === 1 && r.p.limit === 23, r);
console.log('wrong', bad);
process.exit(bad ? 1 : 0);
