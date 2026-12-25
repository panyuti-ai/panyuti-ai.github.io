// How fine should the pictures be? Decided from how long they take.
// One slow picture means nothing, so the middle value counts. But a slow computer with Windows gives its pictures in bursts, one at once
// and then a long wait, so two pictures in a row are always taken together. Some browsers allow only 30 pictures a second, however fast
// the computer is (a phone that saves power, a page inside a page): coarser pictures would not help there, so they come back.
export class Pace {
  constructor(o = {}) {
    this.res = Math.min(1, Math.max(0.5, +o.res || 1));
    this.limit = o.limit === 38 ? 38 : 23;
    this.level = 0;
    this.top = 1;
    this.one = 0;
    this.l = [];
    this.sum = 0;
    this.good = 0;
    this.late = 0;
    this.bad = 0;
    this.since = 99;
    this.tired = false;
  }
  // ms: how long the very first picture took. a computer without a graphics card begins with coarse pictures, not with a standstill
  begin(ms) {
    if (!(ms > 700) || this.res <= 0.5) return false;
    this.res = 0.5;
    this.level = 2;
    return true;
  }
  // ms: how long the last picture took. gives true when something has changed
  add(ms) {
    // very long, now and then: another tab, or something new came into view
    this.late = ms > 400 ? Math.min(5, this.late + 1) : Math.max(0, this.late - 0.1);
    if (ms > 400 && this.late < 3) return false;
    this.sum += ms;
    if (!this.one) {
      this.one = ms;
      return false;
    }
    this.l.push((this.one + ms) / 2);
    this.one = 0;
    if (this.l.length < 23 && this.sum < (this.l.length < 3 ? 8000 : 2500)) return false;
    const m = this.l.sort((a, b) => a - b)[this.l.length >> 1];
    this.l = [];
    this.sum = 0;
    this.since++;
    const was = this.res,
      lv = this.level,
      tr = this.tired,
      half = m > 30 && m < 36.7;
    if (m < 30) this.limit = 23;
    if (m > this.limit) {
      this.good = 0;
      if (this.since < 4 && this.old) {
        this.top = this.old;
      }
      this.old = null;
      if (half && this.from && (this.res <= this.from * 0.78 || (this.res <= 0.5 && ++this.bad > 2))) {
        this.limit = 38;
        this.res = this.from;
        this.from = null;
        this.bad = 0;
      } else {
        if (!half) {
          this.from = null;
          this.bad = 0;
        } else this.from ??= this.res;
        this.res = m > 110 ? 0.5 : Math.max(0.5, this.res * (m > 40 ? 0.72 : 0.86));
        // it cannot get any coarser. twice too slow is enough, and once when it is hopeless
        if (was <= 0.5 && m > 110 && (this.slow += m > 400 ? 2 : 1) > 1) this.tired = true;
      }
    } else {
      this.from = null;
      this.bad = 0;
      if (m < this.limit * 0.9 && this.res < this.top && ++this.good > 5) {
        this.good = 0;
        this.old = this.res;
        this.since = 0;
        this.res = Math.min(this.top, this.res * 1.2);
      }
    }
    this.level = this.res > 0.72 ? 0 : m > this.limit ? 2 : Math.max(1, this.level);
    return was !== this.res || lv !== this.level || tr !== this.tired;
  }
  slow = 0;
}
