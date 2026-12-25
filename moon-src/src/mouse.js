// The mouse is your head: it goes to the right, and you look to the right. That works with a button held down, and without one while you
// walk with W A S D. Then the browser keeps the mouse in the middle, until you press Esc, or until something opens that wants to be clicked.
// Not every browser does that, and none of them right after Esc. Then the mouse turns your head only as long as you walk.
export class Mouse {
  // want: this visitor likes it. o.may(): you walk or drive, and nothing is open. o.changed(): the mouse was taken or given back
  constructor(el, P, want, o) {
    Object.assign(this, { el, P, want, o });
    this.asked = {};
    this.moved = this.freed = this.last = -1e9;
    this.gap = 0;
    this.press = null;
    // you took it back yourself. it is yours until you walk again
    this.wait = false;
    document.addEventListener('pointerlockchange', () => {
      this.press = null;
      if (!this.on) {
        this.freed = performance.now();
        this.wait = !this.mine;
      }
      this.mine = false;
      o.changed(this.on);
    });
    el.addEventListener('contextmenu', e => this.on && e.preventDefault());
  }
  // it belongs to your head
  get on() {
    return document.pointerLockElement === this.el;
  }
  // once in every picture
  step() {
    const now = performance.now();
    this.gap = now - this.last;
    this.last = now;
  }
  // every movement. true: your head has turned, and there is nothing else to do
  move(e) {
    const { P, on } = this;
    if (e.pointerType !== 'mouse') return false;
    if (!on && (e.buttons || !P.keys.walk || !this.free)) return false;
    const x = e.movementX || 0,
      y = e.movementY || 0,
      way = Math.hypot(x, y);
    // now and then Windows tells of a jump over half of the screen that nobody made. on a slow computer one message covers a longer time
    if (!P.cine.busy && way < Math.max(300, innerWidth / 4, Math.min(this.gap, 250) * 8)) {
      if (this.press) this.press.way += way;
      P.drag(x * 0.85, y * 0.85, true);
    }
    if (!on) {
      this.moved = performance.now();
      this.take('move');
    }
    return true;
  }
  // a key for walking goes down, or it is held and repeats itself. Safari takes the mouse only in this very moment
  key(again) {
    if (!again) this.wait = false;
    if (!this.on && this.free && performance.now() - this.moved < 900) this.take('key');
  }
  // may your head have it?
  get free() {
    return this.want && !this.wait && this.o.may();
  }
  take(from) {
    const now = performance.now();
    if (now - this.asked[from] < 500) return;
    this.asked[from] = now;
    try {
      this.el.requestPointerLock()?.catch?.(() => {});
    } catch {
      /* this browser keeps no mouse */
    }
  }
  give() {
    if (!this.on) return;
    this.mine = true;
    document.exitPointerLock();
  }
  // Esc first gives the mouse back, and does nothing else
  esc() {
    if (this.on) {
      document.exitPointerLock();
      return true;
    }
    return performance.now() - this.freed < 200;
  }
  down() {
    this.press = { t: performance.now(), way: 0 };
  }
  // was that a click?
  up() {
    const q = this.press;
    this.press = null;
    return !!q && q.way < 12 && performance.now() - q.t < 600;
  }
}
