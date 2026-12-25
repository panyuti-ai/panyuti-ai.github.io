// Small scenes: "move this from here to there in two seconds, then do that". Can always be skipped.
import { tell } from './again.js';
export const ease = {
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  soft: t => t * t * (3 - 2 * t),
  glide: t => t * t * t * (t * (t * 6 - 15) + 10),
  line: t => t,
  back: t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};
// a movement with a mistake in it is over at once. so the film goes on with the next one, and nobody waits in it for ever
const sure = f => {
  try {
    return f();
  } catch (e) {
    tell(e);
    return true;
  }
};
export class Cine {
  constructor() {
    this.list = [];
    this.fast = false;
    this.busy = 0;
  }
  // key: a name, like "sun". a newer movement with the same name stops the older one
  tween(s, fn, e = ease.soft, key) {
    if (key) this.stop(key);
    return new Promise(ok => {
      if (this.fast || s <= 0) {
        sure(() => fn(1, s));
        ok();
      } else this.list.push({ t: 0, s, fn, e, ok, key });
    });
  }
  stop(key) {
    const old = this.list.filter(a => a.key === key);
    if (old.length) {
      this.list = this.list.filter(a => a.key !== key);
      old.forEach(a => a.ok());
    }
    return old.length > 0;
  }
  wait(s) {
    return this.tween(s, () => {});
  }
  // wait until something has happened, but not longer than s
  until(done, s) {
    return new Promise(ok => {
      if (this.fast || sure(done)) ok();
      else this.list.push({ t: 0, s, fn: () => {}, e: ease.line, ok, done });
    });
  }
  step(dt) {
    if (this.list.length)
      for (const a of [...this.list]) {
        if (!this.list.includes(a)) continue;
        a.t += dt;
        const over = sure(() => {
          const k = this.fast || a.done?.() ? 1 : Math.min(1, a.t / a.s);
          a.fn(a.e(k), a.t);
          return k === 1;
        });
        if (over) {
          const i = this.list.indexOf(a);
          if (i >= 0) this.list.splice(i, 1);
          a.ok();
        }
      }
  }
  // one scene at a time. while it runs, skip() jumps to its end
  async play(fn) {
    if (this.busy) return false;
    this.busy = 1;
    try {
      await fn();
    } finally {
      this.busy = 0;
      this.fast = false;
      const e = this.ends;
      this.ends = null;
      e?.forEach(f => f());
    }
    return true;
  }
  end() {
    return this.busy
      ? new Promise(ok => {
          (this.ends ||= []).push(ok);
        })
      : Promise.resolve();
  }
  skip() {
    if (this.busy) this.fast = true;
  }
}
