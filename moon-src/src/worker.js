// does the slow sums away from the page, so that nothing freezes
import { make, grit, pits, halves, N } from './ground.js';
export function work(lamps, step) {
  const g = make(lamps, step),
    a = {
      heights: g.H,
      hh: g.H.map(halves),
      dd: g.data.map(halves),
      sun: g.data.map(d => {
        const o = new Float32Array(N * N * 2);
        for (let i = 0; i < N * N; i++) {
          o[i * 2] = d[i * 4 + 2];
          o[i * 2 + 1] = d[i * 4 + 3];
        }
        return o;
      }),
      craters: g.craters,
    };
  step(0.96);
  a.grit = halves(grit());
  a.pits = halves(pits());
  return a;
}
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage)
  self.onmessage = e => {
    self.postMessage({ k: 0.02 });
    const a = work(e.data, k => self.postMessage({ k }));
    self.postMessage(
      { done: a },
      [...a.heights, ...a.hh, ...a.dd, ...a.sun, a.grit, a.pits].map(x => x.buffer),
    );
  };
