// Labels on things, the white plate, small texts. Everything is a real button, so keys and screen readers work too.
import * as THREE from 'three';
export const $ = (s, e = document) => e.querySelector(s),
  $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const el = h => {
  const t = document.createElement('template');
  t.innerHTML = h.trim();
  return t.content.firstElementChild;
};
export const store = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem('moon.' + k));
      // something else than expected: as if there was nothing
      return v === null || (d != null && (typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d))) ? d : v;
    } catch {
      return d;
    }
  },
  // a place: so many numbers, or nothing
  spot(k, n) {
    const v = this.get(k, []);
    return v.length === n && v.every(Number.isFinite) ? v : null;
  },
  set(k, v) {
    try {
      localStorage.setItem('moon.' + k, JSON.stringify(v));
    } catch {
      /* private window: then it is only kept until you leave */
    }
  },
};
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const v = new THREE.Vector3();
export class Ui {
  constructor(o) {
    this.o = o;
    this.w = $('#world');
    this.tagsEl = $('#tags');
    this.panel = $('#panel');
    this.body = $('#body');
    this.head = $('#head');
    this.hintEl = $('#hint');
    this.sayEl = $('#say');
    this.live = $('#live');
    this.meterEl = $('#meter');
    this.powerEl = $('#power');
    this.tagOf = new Map();
    this.touch = matchMedia('(pointer: coarse)').matches;
    // the two faces stand on the hint, whether it has one line or two
    new ResizeObserver(() => this.w.style.setProperty('--hint', this.hintEl.offsetHeight + 'px')).observe(this.hintEl);
    this.panel.addEventListener('close', () => {
      if (!this.panel.open) this.shut();
    });
    $('#close').onclick = () => this.close();
    this.body.addEventListener('click', e => {
      const b = e.target.closest('[data-do]');
      if (b) {
        e.preventDefault();
        o.act(b.dataset.do, b.dataset.arg, b);
      }
    });
  }
  cls(n, on) {
    if (this.w.classList.contains(n) === !!on) return;
    this.w.classList.toggle(n, !!on);
    this.kt = 0;
  }
  // ---- the plate
  open(title, html, o = {}) {
    this.head.innerHTML = `<h2 id="ptitle">${title}</h2>${o.lead ? `<p>${o.lead}</p>` : ''}`;
    this.body.innerHTML = html;
    this.body.scrollTop = 0;
    const f = this.onClose;
    this.onClose = null;
    if (this.panel.open) {
      f?.(true);
    }
    this.onClose = o.close || null;
    this.w.classList.add('open');
    this.panel.classList.toggle('wide', !!o.wide);
    if (!this.panel.open) this.panel.show();
    o.ready?.(this.body);
    if (o.focus !== false) (o.focus ? $(o.focus, this.body) : $('#close')).focus({ preventScroll: true });
    this.id = o.id;
  }
  close() {
    if (this.panel.open) {
      this.panel.close();
      this.shut();
    }
  }
  shut() {
    this.w.classList.remove('open');
    const f = this.onClose;
    this.onClose = null;
    f?.();
  }
  get isOpen() {
    return this.panel.open;
  }
  // ---- texts
  say(t, s = 4) {
    this.sayEl.textContent = t;
    this.sayT = t ? s : 0;
    if (t) this.live.textContent = t;
  }
  hint(h) {
    if (this.hintH !== h) {
      this.hintH = h;
      this.hintEl.innerHTML = h || '';
    }
  }
  meter(big, small) {
    if (big === undefined) {
      this.meterEl.innerHTML = '';
      this.mb = null;
      return;
    }
    const k = big + '|' + small;
    if (this.mb !== k) {
      this.mb = k;
      this.meterEl.innerHTML = `<b>${big}</b><small>${small || ''}</small>`;
    }
  }
  power(k) {
    this.powerEl.hidden = k === undefined;
    if (k !== undefined) this.powerEl.firstElementChild.style.transform = `scaleX(${k})`;
  }
  // whose words are at this place of the picture?
  words(x, y) {
    for (const [s, q] of this.tagOf) if (s.seen && q.box && x > q.box[0] && x < q.box[2] && y > q.box[1] && y < q.box[3]) return s;
    return null;
  }
  // ---- labels. they are placed again in every picture
  make(s) {
    const b = el(`<button class="tag dot" type="button"><span></span><i></i></button>`);
    b.addEventListener('click', e => {
      e.stopPropagation();
      this.o.pick(s);
    });
    b.addEventListener('focus', () => {
      if (b.matches(':focus-visible')) this.o.focus(s);
    });
    b.addEventListener('pointerenter', () => {
      this.hover = s;
    });
    b.addEventListener('pointerleave', () => {
      if (this.hover === s) this.hover = null;
    });
    this.tagsEl.append(b);
    const q = { b, span: b.firstElementChild, w: 0, x: -1, y: -1, on: false, text: '' };
    b.style.visibility = 'hidden';
    b.tabIndex = -1;
    this.tagOf.set(s, q);
    return q;
  }
  place(spots, cam, W, H, dt) {
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.sayEl.textContent = '';
    const list = [];
    for (const s of spots) {
      let q = this.tagOf.get(s);
      const at = s.pos ? s.pos() : s.at;
      if (!s.seen || !at) {
        if (q?.on) {
          q.on = false;
          q.b.style.visibility = 'hidden';
          q.b.tabIndex = -1;
        }
        continue;
      }
      q ??= this.make(s);
      v.set(at[0], at[1] + (s.tall || 0), at[2]).project(cam);
      const x = (v.x * 0.5 + 0.5) * W,
        y = (-v.y * 0.5 + 0.5) * H,
        d = Math.hypot(at[0] - cam.position.x, at[1] - cam.position.y, at[2] - cam.position.z),
        vis = v.z < 1 && x > 4 && x < W - 4 && y > 50 && y < H - 14;
      const t = typeof s.label === 'function' ? s.label() : s.label;
      if (t !== q.text) {
        q.text = t;
        q.span.innerHTML = t;
        q.w = 0;
        if (s.mute) q.b.classList.add('mute');
      }
      if (vis !== q.on) {
        q.on = vis;
        q.b.style.visibility = vis ? 'visible' : 'hidden';
      }
      q.b.tabIndex = d < (s.far || 30) ? 0 : -1;
      if (!vis) q.box = null;
      else list.push({ s, q, x, y, d, k: Math.hypot(x / W - 0.5, (y / H - 0.5) * 0.8) + d * (s.star ? 0 : 0.012) - (s.star || 0) });
    }
    list.sort((a, b) => (b.s === this.hover) - (a.s === this.hover) || a.k - b.k);
    const boxes = [],
      pets = this.o.pets(),
      max = this.touch || W < 760 ? 3 : 6;
    let n = 0;
    const keep = this.keep || (this.keep = $$('#hero,#top,#hint,#bar,#pets'));
    if (!this.kt || (this.kt -= dt) <= 0) {
      this.kt = 0.5;
      this.blocks = keep
        .filter(e => (e.id === 'hero' ? !this.w.classList.contains('quiet') : getComputedStyle(e).opacity > 0.3) && e.textContent)
        .map(e => {
          const r = e.getBoundingClientRect();
          return [r.left, r.top, r.right, r.bottom];
        });
      if (this.panel.open) {
        const r = this.panel.getBoundingClientRect();
        this.blocks.push([r.left, r.top, r.right, r.bottom]);
      }
    }
    for (const { s, q, x, y, d } of list) {
      if (!q.w) {
        q.w = q.span.offsetWidth || 1;
        q.h = q.span.offsetHeight || 1;
      }
      const low = y < q.h + 78,
        half = Math.max(q.w / 2, 14),
        cx = Math.min(W - half - 8, Math.max(half + 8, x)),
        top = low ? y - 16 : y - q.h - 16,
        box = [cx - half, low ? y + 14 : top, cx + half, low ? y + 14 + q.h : y - 14],
        hits = (b, m = 0) => b[0] < box[2] + 6 + m && b[2] > box[0] - 6 - m && b[1] < box[3] + 4 + m && b[3] > box[1] - 4 - m,
        free = l => !l.some(b => hits(b)),
        // an animal moves a little all the time. a sign that is there stays until it is really in the way
        clear = !pets.some(p => p.s !== s && hits(p.box, q.show ? -9 : 3)),
        show = s === this.hover || document.activeElement === q.b || (n < max && free(boxes) && free(this.blocks) && clear && !s.dot);
      if (show) {
        boxes.push(box);
        n++;
      }
      q.box = show && [cx - half, top, cx + half, top + q.h];
      const under =
        !show &&
        (this.blocks.some(b => b[0] < x + 9 && b[2] > x - 9 && b[1] < y + 9 && b[3] > y - 9) ||
          pets.some(p => p.s !== s && p.round.some(([a, b, r, l]) => l < d && Math.hypot(a - x, b - y) < r)));
      if (q.under !== under) {
        q.under = under;
        q.b.classList.toggle('under', under);
      }
      if (q.show !== show) {
        q.show = show;
        q.b.classList.toggle('dot', !show);
      }
      if (q.low !== low) {
        q.low = low;
        q.b.classList.toggle('low', low);
      }
      const hot = s === this.hover;
      if (q.hot !== hot) {
        q.hot = hot;
        q.b.classList.toggle('on', hot);
      }
      const px = Math.round((cx - Math.max(q.w, 32) / 2) * 2) / 2,
        py = Math.round(top * 2) / 2,
        sh = Math.round((x - cx) * 2) / 2;
      if (q.sh !== sh) {
        q.sh = sh;
        q.b.style.setProperty('--s', sh + 'px');
      }
      if (px !== q.x || py !== q.y) {
        q.x = px;
        q.y = py;
        q.b.style.transform = `translate(${px}px,${py}px)`;
      }
    }
  }
}
