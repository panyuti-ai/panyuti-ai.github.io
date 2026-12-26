// The home on the Moon. This file only connects the parts and keeps the clock.
import * as THREE from 'three';
import { Scene, early } from './scene.js';
import { assets } from './assets.js';
import { Player, controls, EYE } from './player.js';
import { Mouse } from './mouse.js';
import { Cine, ease } from './cine.js';
import { Ui, $, $$, store, esc, el } from './ui.js';
import { Indoors, taipei } from './indoors.js';
import { Outdoors } from './outdoors.js';
import { Pets } from './pets.js';
import { Suit } from './suit.js';
import { Visor } from './visor.js';
import { Air } from './air.js';
import { Sound } from './sound.js';
import { Term } from './term.js';
import { P as PANEL, places } from './panels.js';
import { FIX, LAMPS, TOOLS, TODO, MAIL, INTRO, HERO, word } from './data.js';
import { EARTH, AR } from './sky.js';
import { H } from './plan.js';
import { read, first } from './warm.js';
import { tell } from './again.js';
import { Laptop } from './laptop.js';
import { work } from './worker.js';
import workerCode from 'worker-text';
const V = (...q) => new THREE.Vector3(...q),
  cl = (x, a, b) => Math.min(b, Math.max(a, x)),
  pause = () =>
    new Promise(r => {
      const c = new MessageChannel();
      c.port1.onmessage = () => r();
      c.port2.postMessage(0);
    });
// where a thing is. null: at the moment it is nowhere
const where = s => (s.pos ? s.pos() : s.at);
// how far the loading is: every kind of work has its share of the way, about as long as it takes on an ordinary computer
const WAY = { page: 3, files: 24, ground: 16, build: 24, read: 17, first: 16 };
export class App {
  constructor(o) {
    this.o = o;
    this.cv = $('#c');
    this.w = $('#world');
    this.time = 0;
    this.told = {};
    this.exp = 1.05;
    this.cine = new Cine();
    this.snd = new Sound();
    this.doneList = store.get('done', {});
    this.secrets = store.get('secret', []);
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)');
  }
  // between two pieces of work: the page breathes, and whoever reads the text in the meantime is left in peace
  async pause() {
    await pause();
    await this.o.wanted?.();
  }
  async build(step, fonts) {
    const o = this.o,
      done = { page: 1 },
      part = k => v => {
        done[k] = Math.max(done[k] || 0, v);
        step(Object.entries(done).reduce((s, [k, v]) => s + WAY[k] * v, 0) / 100);
      };
    const data = assets(part('files'), o.alone),
      wait = this.ground(part('ground')),
      rest = () => this.pause();
    data.catch(() => {});
    data.shapes.catch(() => {});
    await fonts;
    const pre = {};
    for (const [k, f] of Object.entries(early)) {
      await rest();
      await data.shapes;
      pre[k] = f();
    }
    const a = (this.assets = await data);
    a.ground = await wait;
    const sc = (this.sc = new Scene(this.cv, a, { ...o.gl, lamps: LAMPS.length, later: true, pre }));
    const built = part('build');
    await sc.run(k => built(k * 0.8), rest);
    this.size();
    this.ui = new Ui({
      act: (k, v, b) => this.act(k, v, b),
      pick: s => this.pick(s),
      focus: s => this.face(s),
      pets: () => this.pets?.shapes() || [],
    });
    this.P = new Player(sc, this.cine, { calm: store.get('calm', this.reduce.matches), on: (k, v) => this.event(k, v) });
    this.term = new Term(this);
    this.laptop = new Laptop(this, a.desk);
    this.inside = new Indoors(this);
    this.outside = new Outdoors(this);
    this.air = a.air && new Air(a.air);
    this.you = this.self(a.suit);
    this.pets = await this.animals(a.pets);
    this.spots = [...this.inside.spots, ...this.outside.spots, ...(this.pets?.spots || [])];
    sc.lampAt.forEach((l, i) => {
      l.on = LAMPS[i].wait ? 0.5 : 1;
    });
    this.mouse = new Mouse(this.cv, this.P, store.get('steer', true), {
      may: () => !this.intro && !this.cine.busy && !this.ui.isOpen && ['walk', 'drive'].includes(this.m),
      changed: on => {
        this.ui.cls('steer', on);
        this.aim(null);
        this.hints();
      },
    });
    this.pad = controls(this.cv, this.P, {
      mouse: this.mouse,
      over: this.ui.tagsEl,
      tap: e => this.tap(e),
      move: e => this.point(e),
      space: d => this.space(d),
      key: e => this.key(e),
      use: aimed => (aimed ? this.shoot() : this.use()),
      back: () => this.back(),
      moved: () => this.moved(),
      down: e => (this.m === 'pet' ? this.pets.point(e) : this.outside.down?.(e)),
      start: e => this.m === 'helm' && this.outside.helm.down(...this.xy(e)),
      up: e => (this.m === 'pet' ? this.pets.lift() : this.outside.up?.(e)),
    });
    this.touchPad();
    this.nav();
    built(1);
    this.P.fov = this.P.fovT = this.fit(56);
    this.P.look();
    await read(sc, part('read'), rest);
    if (this.pets && !sc.reads(...this.pets.list.map(p => p.coat.group))) this.part();
    if (this.you && !sc.reads(this.you.group)) this.nobody();
    sc.refused = !sc.reads(sc.scene);
    this.first = async () => {
      if (sc.refused) return false;
      this.ready();
      return (await first(sc, this.time, part('first'), rest)) && !sc.refused;
    };
  }
  // you, for the sun and for the golden visor. if something is wrong with the suit, you have no shadow, and everything else is there
  self(file) {
    const { sc } = this;
    if (!file) return null;
    try {
      const you = new Suit(file, sc.S);
      sc.scene.add(you.group);
      const visor = (this.visor = new Visor(sc, this.P, you, this.air));
      sc.visor = { first: f => visor.first(f), draw: () => this.safe('visor', () => visor.draw(), true) };
      return you;
    } catch (e) {
      console.warn('You have no shadow today:', e?.stack || e);
      return this.nobody();
    }
  }
  nobody() {
    const { sc } = this;
    if (this.you) {
      sc.scene.remove(this.you.group);
      for (const m of this.you.group.children) m.material.dispose();
    }
    return (this.you = this.visor = sc.visor = null);
  }
  // where your body is when it does not stand on its own two feet (suit.js)
  body() {
    const { P } = this;
    if (P.mode === 'seat' && P.seat?.kind === 'egg') return this.inside.body();
    return P.area === 'out' ? this.outside.body() : undefined;
  }
  // Mocha and the puppy. if something is wrong with them, the Moon is there without them
  async animals(files) {
    if (!files) return null;
    try {
      return await new Pets(this, files).ready();
    } catch (e) {
      console.warn('The animals stay asleep:', e?.stack || e);
      $('#pets').hidden = true;
      return null;
    }
  }
  // this graphics card cannot read how the animals are drawn. drawing them anyway would take the whole picture away
  part() {
    console.warn('The animals stay at home: this graphics card cannot draw them.');
    const { list, spots } = this.pets;
    this.pets = null;
    this.sc.scene.remove(...list.map(p => p.coat.group));
    this.spots = this.spots.filter(s => !spots.includes(s));
    $('#pets').hidden = true;
  }
  // the slow sums run beside the page. where that is not allowed, they run here
  ground(step) {
    const n = LAMPS.length;
    return new Promise(ok => {
      let w;
      const here = async () => {
        await pause();
        ok(work(n, step));
      };
      try {
        w = new Worker(URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' })));
      } catch {
        return here();
      }
      let alive = false;
      const t = setTimeout(() => {
        if (!alive) {
          w.terminate();
          here();
        }
      }, 2500);
      w.onmessage = e => {
        alive = true;
        if (e.data.k) step(e.data.k);
        else {
          clearTimeout(t);
          w.terminate();
          ok(e.data.done);
        }
      };
      w.onerror = e => {
        e.preventDefault?.();
        clearTimeout(t);
        w.terminate();
        here();
      };
      w.postMessage(n);
    });
  }
  // how large the picture should be now: width, height, dots of the screen for one step
  // never more dots than a 4K screen has: the memory of a small graphics card would not last for a wall of screens
  get want() {
    const w = this.w.clientWidth || innerWidth || 1,
      h = this.w.clientHeight || innerHeight || 1;
    return [w, h, Math.min(devicePixelRatio || 1, this.o.dpr || 1.5, Math.sqrt(8.3e6 / w / h)) * (this.res || 1)];
  }
  get fits() {
    const [w, h, d] = this.want;
    return w === this.W && h === this.H && d === this.dpr;
  }
  size() {
    [this.W, this.H, this.dpr] = this.want;
    this.sc.size(this.W, this.H, this.dpr);
    if (this.P) {
      const f = this.fit(56);
      if (this.P.mode === 'walk') this.P.fovT = f;
      this.outside?.size?.();
    }
  }
  // on narrow screens the eyes open wider, so that the whole window fits
  fit(f) {
    const a = this.W / this.H;
    return a >= 1.25 ? f : Math.min(86, (2 * Math.atan((Math.tan((f * Math.PI) / 360) * 1.25) / a) * 180) / Math.PI);
  }
  // ---- looking at a thing while the plate is open: the thing stays beside the plate
  frame(v) {
    const P = this.P,
      f = this.fit(v.fov || 56);
    let [y, p] = P.angles(v.at, V(...v.p));
    const r = this.ui.panel.getBoundingClientRect(),
      t = Math.tan((f * Math.PI) / 360);
    if (r.width > this.W * 0.9) p -= Math.atan(t * Math.min(0.62, r.height / this.H));
    else y -= Math.atan(((t * this.W) / this.H) * Math.min(0.55, (this.W - r.left) / this.W));
    return { dir: [y, p], fov: f };
  }
  // in the rover, the chair, at the telescope or at golf you stay where you are: the plate opens beside it
  get sits() {
    return !['walk', 'panel', 'egg', 'cine'].includes(this.m);
  }
  async visit(view, panel) {
    if (this.cine.busy) return;
    this.laptop.close(true);
    const P = this.P,
      p = panel();
    if (this.sits) {
      this.ui.open(p.title, p.html, {
        ...p,
        close: sw => {
          if (!sw && !this.gone) this.snd.fx('close');
        },
      });
      this.snd.fx('open');
      return;
    }
    if (P.seat) this.unseat(true);
    this.back1 ??= { x: P.pos.x, z: P.pos.z };
    this.ui.open(p.title, p.html, { ...p, close: sw => sw || this.leave() });
    this.snd.fx('open');
    this.mode('panel');
    P.mode = 'cine';
    P.range = null;
    await this.cine.play(() => P.fly(view.p, view.at, 1.25, this.frame(view)));
    if (this.ui.isOpen) {
      P.mode = 'seat';
      P.range = [P.yaw, P.pitch, 0.5, 0.35];
    }
  }
  // you sit down in front of the laptop, and its screen is a desktop (laptop.js). app: this program is open at once
  async sit(app) {
    if (this.cine.busy || this.sits || this.P.area === 'out') return;
    const { P, laptop } = this;
    this.gone = true;
    this.ui.close();
    this.gone = false;
    if (P.seat) this.unseat(true);
    this.back1 ??= { x: P.pos.x, z: P.pos.z };
    this.lampOpen = null;
    this.snd.fx('open');
    this.w.classList.add('mac');
    this.inside.screen();
    this.mode('panel');
    P.mode = 'cine';
    P.range = null;
    await this.cine.play(() => {
      const v = laptop.view();
      return P.fly(v.p, null, 1.35, { dir: v.dir, fov: v.fov });
    });
    P.mode = 'seat';
    P.range = [P.yaw, P.pitch, 0, 0];
    laptop.open(app);
  }
  // jump to the end of whatever is moving
  async free() {
    for (let i = 0; i < 30 && this.cine.busy; i++) {
      this.cine.skip();
      await this.cine.end();
      await pause();
    }
  }
  shut() {
    this.laptop?.close(true);
    this.gone = true;
    this.ui.close();
    this.gone = false;
    this.back1 = null;
    this.lampOpen = null;
  }
  async leave() {
    this.lampOpen = null;
    if (this.gone) return;
    this.snd.fx('close');
    if (this.cine.busy) await this.free();
    if (this.m !== 'panel' || this.ui.isOpen || this.laptop.on) return;
    const P = this.P,
      b = this.back1;
    this.back1 = null;
    const q = P.eye.clone(),
      out = P.area === 'out';
    await this.cine.play(async () => {
      P.mode = 'cine';
      const t = V(q.x, 0, q.z),
        pos = P.pos.clone();
      P.pos.copy(t);
      P.push(P.pos);
      const x = P.pos.x,
        z = P.pos.z,
        y = P.floor(x, z, out ? q.y - EYE + 0.5 : 0) + EYE;
      P.pos.copy(pos);
      const d = [P.yaw, cl(P.pitch, -0.35, 0.2)];
      await P.fly([x, y, z], null, 0.8, { dir: d, fov: this.fit(56) });
      P.stand(x, z);
      P.fovT = this.fit(56);
    });
    this.mode('walk');
  }
  mode(m, text) {
    this.m = m;
    const P = this.P;
    this.ui.cls('stay', m !== 'walk');
    if (m !== 'walk') this.ui.cls('quiet', true);
    this.ui.cls('out', P.area === 'out');
    this.ui.cls('busy', m === 'cine');
    this.ui.cls('drive', m === 'drive');
    this.ui.cls('golf', m === 'golf');
    this.ui.cls('helm', m === 'helm');
    this.ui.cls('star', m === 'star' || m === 'scope');
    this.ui.cls('scope', m === 'scope');
    if (text) this.ui.say(text, 6);
    this.bar();
    this.hints();
  }
  // ---- the row of buttons at the bottom
  bar() {
    const m = this.m,
      out = this.P.area === 'out',
      b = [],
      snd = ['sound', this.snd.on ? 'Sound on' : 'Sound off', this.snd.on];
    const std = [['places', 'Places'], ['photo', 'Postcard'], snd, ['help', '?']];
    if (m === 'walk') b.push([out ? 'goin' : 'goout', out ? 'Go inside' : 'Go outside', 'main'], ...(this.outside?.more() || []), ...std);
    else if (m === 'egg')
      b.push(['up', 'Get up', 'main'], ['nextrec', this.snd.track < 0 ? 'Put on a record' : 'Next record'], ['photo', 'Postcard'], snd);
    else if (m === 'pet') b.push(['rise', 'Stand up', 'main'], ['photo', 'Postcard'], snd);
    else if (m === 'panel') b.push(...(this.W > 860 ? std : []));
    else b.push(...(this.outside.bar?.(m, snd) || []));
    const k = JSON.stringify(b);
    if (k === this.barK) return;
    this.barK = k;
    const e = $('#bar');
    e.innerHTML = b
      .map(
        ([id, t, x]) =>
          `<button type="button" class="pill${x === 'main' ? ' main' : ''}" data-id="${id}"${typeof x === 'boolean' ? ` aria-pressed="${x}"` : ''}${id === 'help' ? ' aria-label="Help and comfort"' : ''}>${id === 'sound' ? `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z" fill="currentColor"/><path d="${x ? 'M15.6 9a4.2 4.2 0 0 1 0 6M18.2 6.6a7.6 7.6 0 0 1 0 10.8' : 'M16 9.4l5 5.2M21 9.4l-5 5.2'}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><span>${t}</span>` : t}</button>`,
      )
      .join('');
    this.ui.kt = 0;
  }
  hints() {
    const m = this.m,
      out = this.P.area === 'out',
      esc = '<kbd>esc</kbd> get the mouse back';
    this.ui.hint(
      this.ui.touch
        ? ''
        : this.mouse?.on
          ? m === 'drive'
            ? `${this.outside.hint(m)} &nbsp; ${esc}`
            : `<kbd>click</kbd> use what you look at &nbsp; ${esc}`
          : m === 'walk'
            ? out
              ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk &nbsp; <kbd>space</kbd> jump, hold it to fly higher'
              : '<kbd>space</kbd> jump, you are light here'
            : m === 'egg'
              ? '<kbd>drag</kbd> look around'
              : m === 'pet'
                ? 'Stroke the fur with the mouse, or hold <kbd>space</kbd>'
                : this.outside.hint?.(m) || '',
    );
  }
  nav() {
    const go = e => {
      const b = e.target.closest('[data-nav],[data-id]');
      if (!b) return;
      const k = b.dataset.nav || b.dataset.id;
      if (k === 'plain' || !this.P) return;
      this.act(k);
    };
    $('#top').addEventListener('click', go);
    $('#bar').addEventListener('click', go);
    $('#load').addEventListener('click', go);
  }
  act(k, v, b) {
    const S = this.snd,
      I = this.inside,
      O = this.outside,
      P = this.P;
    if (this.cine.busy && !['sound', 'photo', 'copymail'].includes(k)) {
      const go = !this.next;
      this.next = [k, v, b];
      if (go)
        this.free().then(() => {
          const n = this.next;
          this.next = null;
          this.act(...n);
        });
      return;
    }
    S.fx('click');
    const f = {
      home: () => (this.ui.isOpen ? this.ui.close() : this.act('about')),
      about: () => this.visit(P.area === 'out' ? O.viewHere() : I.view.certs, () => ({ id: 'about', ...PANEL.about() })),
      things: () =>
        P.area === 'out'
          ? this.visit(O.viewHere(), () => ({ id: 'things', ...PANEL.things(), ready: q => this.term.mount(q.querySelector('#term')) }))
          : this.visit(I.view.rack, () => ({ id: 'things', ...PANEL.things(), ready: q => this.term.mount(q.querySelector('#term')) })),
      questions: () => (P.area === 'out' ? this.act('things') : I.questions()),
      garden: () => I.skill(0),
      mail: () => this.mail(),
      goout: () => this.goOut(),
      goin: () => this.goIn(),
      places: () => this.map(),
      photo: () => this.photo(),
      sound: () => this.sound(),
      help: () => this.help(),
      up: () => this.unseat(),
      rise: () => this.pets.rise(),
      nextrec: () => (I.record(), this.bar()),
      fix: () => {
        if (!this.ui.isOpen)
          return this.visit(P.area === 'out' ? O.viewHere() : I.view.laptop, () => ({
            id: 'fix',
            ...PANEL.fix(FIX.find(q => q.id === v) || FIX[0]),
          }));
        const x = FIX.find(q => q.id === v) || FIX[0],
          i = LAMPS.indexOf(x),
          at = this.lampOpen != null;
        if (at) this.lampOpen = i;
        const p = PANEL.fix(x, at ? { next: ((i + 1) % LAMPS.length) + 1 } : { back: this.ui.id === 'questions' ? 'questions' : 'things' });
        this.ui.open(p.title, p.html, { id: 'fix', lead: p.lead, close: this.ui.onClose });
      },
      nextlamp: () => O.lamp((+v - 1) % LAMPS.length),
      skill: () =>
        P.area === 'out'
          ? (() => {
              const p = PANEL.skill(TOOLS[+v]);
              this.ui.open(p.title, p.html, { id: 'skill', lead: p.lead, close: this.ui.onClose });
            })()
          : I.skill(+v),
      nextskill: () => {
        const i = (TOOLS.findIndex(t => t.name === v) + 1) % TOOLS.length;
        this.act('skill', i);
      },
      place: () => this.place(v),
      copymail: () => this.copy(MAIL, b),
      arrive: () => this.arrive?.(),
      closeit: () => this.ui.close(),
    }[k];
    f ? f() : O.act?.(k, v, b);
  }
  async copy(t, b) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(t);
      ok = true;
    } catch {
      const s = getSelection(),
        r = document.createRange(),
        a = $('#body a[href^="mailto"]');
      if (a) {
        r.selectNodeContents(a);
        s.removeAllRanges();
        s.addRange(r);
      }
    }
    if (b) {
      const w = b.textContent;
      b.textContent = ok ? 'Copied' : 'Press Ctrl+C now';
      setTimeout(() => {
        b.textContent = w;
      }, 2200);
    }
  }
  // ---- picking things
  hit(x, y) {
    let best = null,
      bd = 1,
      far = 0;
    const c = this.sc.cam,
      k = this.H / 2 / Math.tan((c.fov * Math.PI) / 360),
      v = V();
    for (const s of this.spots) {
      const at = s.seen && s.r && where(s);
      if (!at) continue;
      v.set(...at);
      const d = v.distanceTo(c.position);
      v.project(c);
      if (v.z > 1) continue;
      const px = (v.x * 0.5 + 0.5) * this.W,
        py = (-v.y * 0.5 + 0.5) * this.H,
        r = Math.max(15, (s.r * k) / d),
        q = Math.hypot(px - x, py - y) / r;
      if (q < bd) {
        bd = q;
        best = s;
        far = d;
      }
    }
    // an animal stands in front of it
    const p = this.pets?.at(x, y);
    return p && !(best && far < p.d) ? p.s : best;
  }
  xy(e) {
    const r = this.cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  point(e) {
    if (this.m === 'pet') return this.pets.point(e);
    if (e.pointerType === 'touch' || this.P.held) return;
    const s = this.m === 'walk' || this.m === 'helm' ? this.hit(...this.xy(e)) : null;
    this.aim(s);
  }
  // the thing you point at
  aim(s) {
    this.ui.hover = s;
    this.cv.classList.toggle('on', !!s);
    $('#aim').classList.toggle('on', !!s);
  }
  // a click while the mouse is your head: the thing you look at
  shoot() {
    if (this.intro || this.cine.busy) this.cine.skip();
    else if (this.m === 'walk' && this.ui.hover) this.pick(this.ui.hover);
  }
  tap(e) {
    if (this.intro || this.cine.busy) {
      this.cine.skip();
      return;
    }
    const [x, y] = this.xy(e);
    if ((this.sits || this.m === 'walk') && this.ui.isOpen && !['birth', 'name'].includes(this.ui.id)) {
      this.ui.close();
      return;
    }
    if (this.m === 'pet') return this.pets.tap(x, y);
    if (this.outside.tap?.(x, y, e)) return;
    if (this.m === 'panel') {
      this.back();
      return;
    }
    if (this.m !== 'walk') return;
    const s = this.hit(x, y);
    if (s) return this.pick(s);
    const g = this.onGround(x, y);
    if (g) {
      this.P.go(g.x, g.z);
      this.outside.mark?.(g);
    }
  }
  onGround(x, y) {
    const c = this.sc.cam,
      d = V((x / this.W) * 2 - 1, 1 - (y / this.H) * 2, 0.5)
        .unproject(c)
        .sub(c.position)
        .normalize(),
      o = c.position;
    if (this.P.area === 'room') {
      if (d.y > -0.05) return null;
      const t = -o.y / d.y;
      return t < 9 ? o.clone().addScaledVector(d, t) : null;
    }
    let t = 0.5,
      p = V();
    for (let i = 0; i < 160; i++) {
      p.copy(o).addScaledVector(d, t);
      if (p.y < this.P.floor(p.x, p.z, p.y + 0.3)) return t < 90 ? p : null;
      t += 0.12 + t * 0.035;
    }
    return null;
  }
  pick(s) {
    if (this.cine.busy) {
      this.cine.skip();
      return;
    }
    if (this.m !== 'walk' && this.m !== 'panel' && s.area !== 'sky' && s.in !== this.m) return;
    s.act();
  }
  face(s) {
    const at = where(s);
    if (at && this.m === 'walk') this.P.face(at);
  }
  use() {
    const c = this.sc.cam,
      v = V(),
      f = c.getWorldDirection(V());
    let b = null,
      q = 0.55;
    for (const s of this.spots) {
      const at = s.seen && s.r && where(s);
      if (!at) continue;
      v.set(...at).sub(c.position);
      const d = v.length();
      if (d > 7) continue;
      const k = 1 - v.normalize().dot(f) + d * 0.03 + (s.mute ? 0.12 : 0);
      if (k < q) {
        q = k;
        b = s;
      }
    }
    if (b) this.pick(b);
  }
  space(down) {
    if (this.intro) {
      if (down) this.cine.skip();
      return;
    }
    if (this.cine.busy) {
      if (down) this.cine.skip();
      return;
    }
    if (this.outside.space?.(down)) return;
    if (this.m === 'pet') {
      this.pets.hand.auto = down;
      return;
    }
    if (this.m === 'egg') {
      if (down) this.unseat();
      return;
    }
    this.P.jump(down);
  }
  moved() {
    if (this.intro) return;
    this.ui.cls('quiet', true);
    if (this.m === 'egg') this.unseat();
    if (this.m === 'pet') this.pets.rise();
  }
  back() {
    if (this.laptop.on) this.laptop.close();
    else if (this.ui.isOpen) this.ui.close();
    else if (this.cine.busy) this.cine.skip();
    else if (this.m === 'egg') this.unseat();
    else if (this.m === 'pet') this.pets.rise();
    else this.outside.back?.();
  }
  // with a Chinese input method on, the browser does not say which letter it was. then the place of the key on the keyboard counts
  key(e) {
    const k = e.code,
      ch = (/^[a-z0-9 ]$/i.test(e.key) ? e.key : /^(?:Key|Digit)(\w)$/.exec(k)?.[1] || (e.key?.length === 1 ? e.key : '')).toLowerCase();
    if (this.intro) {
      this.cine.skip();
      return;
    }
    if (k === 'Escape') {
      if (this.w.classList.contains('shot')) {
        this.ui.cls('shot', false);
        return;
      }
      if (!this.mouse.esc()) this.back();
      return;
    }
    let n = 0;
    const late = this.late;
    this.late = null;
    clearTimeout(this.lateT);
    if (ch) {
      const w = (this.word = ((this.word || '') + ch).slice(-12));
      clearTimeout(this.wordT);
      this.wordT = setTimeout(() => {
        this.word = '';
      }, 2500);
      if (this.outside.typed(w)) {
        this.word = '';
        return;
      }
      n = this.outside.begins(w);
    }
    if (late && n < 2) late();
    if (this.outside.key?.(e)) return;
    const f = {
      KeyE: () => this.use(),
      KeyL: () => this.inside.light(),
      KeyR: () => this.inside.record(),
      KeyM: () => (this.ui.isOpen ? this.ui.close() : this.map()),
      KeyP: () => this.photo(),
      KeyH: () => this.ui.say(this.w.classList.toggle('shot') ? 'Only the Moon. H brings everything back.' : '', 3),
      BracketLeft: () => this.sun(-1),
      BracketRight: () => this.sun(1),
      KeyG: () => this.gravity(),
      KeyN: () => this.sound(),
      KeyZ: () => this.pets?.call(0),
      KeyX: () => this.pets?.call(1),
      KeyV: () => this.pets?.call(),
      Slash: () => this.help(),
    }[k];
    if (f && !(e.target.closest?.('dialog') && k === 'KeyE')) {
      if (!n) return f();
      this.late = f;
      this.lateT = setTimeout(() => {
        this.late = null;
        f();
      }, 480);
      return;
    }
    const d = ch === ' ' ? 0 : +ch;
    if (d >= 1 && d <= LAMPS.length && this.m === 'walk') this.place('lamp' + d);
  }
  gravity() {
    const L = [
        ['the Moon', 1.62],
        ['the Earth', 9.81],
        ['Jupiter', 24.8],
        ['a small rock', 0.25],
      ],
      P = this.P;
    this.gi = ((this.gi || 0) + 1) % L.length;
    P.g = L[this.gi][1];
    this.ui.say(this.gi ? `You borrowed the gravity of ${L[this.gi][0]}. Jump.` : 'Back to the gravity of the Moon.', 4);
  }
  // the sun: at once, or in some seconds. sunWant = where it is going to stand
  sunAt(t) {
    this.cine.stop('sun');
    this.sunGoal = undefined;
    this.sc.day(t);
  }
  sunTo(to, sec) {
    const from = this.sc.t;
    this.sunGoal = to;
    return this.cine.tween(
      this.P.calm ? 0.01 : sec,
      k => {
        this.sc.day(from + (to - from) * k);
        if (k === 1) this.sunGoal = undefined;
      },
      undefined,
      'sun',
    );
  }
  get sunWant() {
    return this.sunGoal ?? this.sc.t;
  }
  sun(d) {
    const t = cl(this.sunWant + d * 0.06, -1, 1);
    this.sunAt(t);
    this.ui.say(`Sun ${this.sc.el > 0 ? Math.round(this.sc.el) + '° up' : 'below the hills'}`, 1.6);
  }
  sound(v) {
    this.snd.toggle(v);
    if (this.snd.on) {
      this.snd.space(this.P.area === 'out' ? 'out' : 'room', 0);
      if (this.inside.wantRec) this.snd.play(this.inside.wantRec);
      this.snd.fx('win');
    }
    this.bar();
  }
  done(k, note) {
    if (this.doneList[k] && (note === undefined || this.doneList[k] === note)) return;
    const first = !this.doneList[k];
    this.doneList[k] = note || true;
    store.set('done', this.doneList);
    if (first) {
      this.snd.fx('win');
      const n = Object.keys(this.doneList).length;
      this.ui.say(
        n === TODO.length
          ? `All ${word(TODO.length)}. This Moon is a little bit yours now.`
          : `${n} of ${TODO.length}: ${TODO.find(t => t[0] === k)[1]}`,
        5,
      );
      if (n === TODO.length) this.outside.party?.();
    }
  }
  secret(k) {
    if (this.secrets.includes(k)) return;
    this.secrets.push(k);
    store.set('secret', this.secrets);
  }
  todo() {
    const v = this.inside.view.sticky,
      go = () => ({ id: 'todo', ...PANEL.todo(this.doneList, this.secrets) });
    this.visit(this.P.area === 'out' ? this.outside.viewHere() : v, go);
  }
  help() {
    this.visit(this.here(), () => ({
      id: 'help',
      ...PANEL.help(this.ui.touch),
      ready: b => {
        const c = b.querySelector('#calm'),
          s = b.querySelector('#sun'),
          m = b.querySelector('#steer');
        c.checked = this.P.calm;
        c.onchange = () => {
          this.P.calm = c.checked;
          store.set('calm', c.checked);
        };
        if (m) {
          m.checked = this.mouse.want;
          m.onchange = () => store.set('steer', (this.mouse.want = m.checked));
        }
        s.value = this.sc.t;
        s.oninput = () => this.sunAt(+s.value);
      },
    }));
  }
  here() {
    const P = this.P,
      d = P.cam.getWorldDirection(V()).multiplyScalar(4).add(P.eye);
    return { p: P.eye.toArray(), at: d.toArray(), fov: 56 };
  }
  map() {
    this.visit(this.here(), () => ({ id: 'places', title: 'Places', wide: true, html: places(this.outside.map?.()) }));
  }
  chart() {
    const c = this.outside.stars.own;
    this.visit({ p: [0.92, 2.05, 2.75], at: [0.92, 2.45, 4.33], fov: 42 }, () => ({
      title: c ? esc(c.name) : 'Not mapped yet',
      html: c
        ? `<p>Your constellation, ${c.pts.length} stars. It is up there now, over the house.</p><button class="act" type="button" data-do="place" data-arg="chair">Look at it</button>`
        : `<p>There is a piece of sky without a name. Lie down in the chair outside, connect a few stars and give them one. It stays up there for you.</p><button class="act" type="button" data-do="place" data-arg="chair">Take me to the chair</button>`,
    }));
  }
  // ---- Taiwan on the globe in the sky
  taiwan() {
    const s = this.sc.sky,
      u = s.u.at.value,
      la = (23.7 * Math.PI) / 180,
      dl = (121 * Math.PI) / 180 - u.x,
      e = [Math.cos(la) * Math.sin(dl), Math.sin(la), Math.cos(la) * Math.cos(dl)],
      c = Math.cos(u.y),
      q = Math.sin(u.y),
      t = Math.tan(AR),
      d = EARTH.clone()
        .addScaledVector(s.basis[0], e[0] * t)
        .addScaledVector(s.basis[1], (c * e[1] - q * e[2]) * t),
      o = this.sc.cam.position;
    return [o.x + d.x * 900, o.y + d.y * 900, o.z + d.z * 900];
  }
  home() {
    const out = this.P.area === 'out',
      p = out ? this.P.eye.toArray() : [-0.1, 1.66, 0.1],
      d = EARTH;
    this.visit({ p, at: [p[0] + d.x * 9, p[1] + d.y * 9, p[2] + d.z * 9], fov: 30 }, () => ({
      title: "Taiwan, where I'm from",
      lead: `It is ${taipei()} there now, ${taipei({ weekday: 'long' })}.`,
      html: `<p>An island on the edge of the Pacific, and 384,400 km from this window. Light needs 1.28 seconds for one way. So even the fastest possible ping to home takes more than two and a half seconds.</p><button class="act" type="button" data-do="place" data-arg="scope">Look through the telescope</button><button class="act b" type="button" data-do="place" data-arg="dish">Ping it</button>`,
    }));
  }
  mail() {
    const out = this.P.area === 'out';
    this.visit(out ? this.outside.viewRocket() : this.inside.view.laptop, () => ({
      id: 'mail',
      ...PANEL.mail(),
      focus: '#msg',
      ready: b => {
        b.querySelector('#mailf').onsubmit = e => {
          e.preventDefault();
          this.outside.send(b.querySelector('#msg').value.trim());
        };
      },
    }));
  }
  // ---- moving between places
  async blink(fn) {
    const e = (this.lids ??= (() => {
        const x = el(
          '<div aria-hidden="true" style="position:absolute;inset:0;background:#05070d;opacity:0;pointer-events:none;z-index:4"></div>',
        );
        this.w.append(x);
        return x;
      })()),
      s = this.P.calm ? 0.12 : 0.28;
    await this.cine.tween(s, k => {
      e.style.opacity = k;
    });
    try {
      await fn();
    } finally {
      // whatever went wrong behind them, the eyes open again
      await this.cine.tween(s * 1.4, k => {
        e.style.opacity = 1 - k;
      });
    }
  }
  async place(k) {
    const P = this.P,
      I = {
        desk: [0, 1.0, [0, 1.2, -2]],
        egg: [0.9, 1.2, [2.1, 1.2, 0]],
        garden: [-1.2, 2.5, [-1.39, 1.2, 4.1]],
        bed: [-1.2, 1.4, [-2.6, 1.0, 1.3]],
        record: [0.5, 2.9, [0.5, 0.9, 4.1]],
        switch: [2.0, 2.2, [2.92, 1.1, 2.1]],
      }[k];
    this.shut();
    this.ui.cls('quiet', true);
    this.ui.say('');
    if (P.seat) this.unseat(true);
    this.outside.quit?.();
    this.pets?.quit();
    if (I)
      return this.cine.play(() =>
        this.blink(() => {
          this.inAir();
          P.area = 'room';
          P.stand(I[0], I[1], 'room');
          P.face(I[2], true);
          P.fov = P.fovT = this.fit(56);
          this.pets?.put();
          this.mode('walk');
        }),
      );
    if (k === 'out') k = 'porch';
    return this.outside.place(k);
  }
  inAir() {
    this.snd.space('room', 0.6);
    this.sc.house.parts.helmet.visible = true;
    this.exp = 1.08;
  }
  noAir() {
    this.snd.space('out', 0.6);
    this.sc.house.parts.helmet.visible = false;
  }
  unseat(now) {
    const P = this.P,
      s = P.seat;
    if (!s) return;
    P.seat = null;
    P.range = null;
    if (now) return;
    if (s.kind === 'egg')
      this.cine
        .play(async () => {
          P.mode = 'cine';
          await P.fly([1.15, EYE, 0.95], [0.2, 1.5, -2], 1.1, { fov: this.fit(56) });
          P.stand(1.15, 0.95, 'room');
        })
        .then(() => this.mode('walk'));
  }
  // you and the animals use the same doors. whoever needs one wider open gets it
  wish(door, k, who) {
    const all = ((this.doors ??= {})[door] ??= {});
    all[who] = k;
    return Math.max(...Object.values(all));
  }
  innerDoor(k, who = 'you') {
    this.sc.house.turn('doorIn', [0, 0, 0], [0, 0, 1.14 * this.wish('in', k, who)]);
  }
  // two skins, one door: the inner side belongs to the room, the outer side to the yard
  outerDoor(k, who = 'you') {
    k = this.wish('out', k, who);
    const d = [0.17 * Math.min(1, k * 6), 0, -1.2 * ease.soft(Math.max(0, (k - 0.1) / 0.9))];
    this.sc.house.turn('doorOut', [0, 0, 0], d);
    this.sc.yard.turn('doorOut', [0, 0, 0], d);
  }
  // out through the small room
  async goOut() {
    if (this.cine.busy || this.P.area === 'out') return;
    const P = this.P,
      h = this.sc.house,
      S = this.sc.S,
      ui = this.ui,
      snd = this.snd,
      first = !store.get('went', 0),
      q = first ? 1 : 0.62,
      T = s => s * q,
      z = H.door.z;
    this.shut();
    if (P.seat) this.unseat(true);
    store.set('went', 1);
    await this.cine.play(async () => {
      this.mode('cine');
      P.mode = 'cine';
      ui.cls('quiet', true);
      const c = this.cine;
      if (P.calm) {
        await this.blink(async () => {
          P.area = 'out';
          this.noAir();
          P.stand(6.6, 2.92, 'out');
          P.face([3.2, 1.5, -12], true);
          this.pets?.put();
        });
        return;
      }
      // whoever comes along runs ahead. F.at tells them how far we are, see filmOut in pet.js
      const F = this.pets?.start('filmOut', [6.62, z - 0.05], [2.6, 2.1, -14]);
      await P.fly([1.72, 1.55, 2.62], [2.7, 1.5, 2.12], T(1.3));
      snd.fx('click');
      const pv = h.w.pivot.helmet,
        e = P.eye.clone();
      ui.say('Helmet first.', 2);
      c.tween(
        T(0.9),
        k => {
          h.turn(
            'helmet',
            [0, k * 2.4, 0],
            [(e.x - pv[0]) * k, (e.y - pv[1] + 0.02) * k + Math.sin(k * Math.PI) * 0.12, (e.z - pv[2]) * k],
            1 + k * 0.25,
          );
        },
        ease.in,
      ).then(() => {
        h.parts.helmet.visible = false;
        h.turn('helmet');
      });
      await c.wait(T(0.75));
      ui.cls('out', true);
      snd.fx('switch');
      P.fly([1.95, 1.55, z], [3.2, 1.45, z], T(0.9));
      await c.wait(T(0.35));
      snd.fx('door');
      await c.tween(T(1.0), k => this.innerDoor(k));
      if (F) {
        F.at = 1;
        await P.fly([3.45, 1.24, z], [4.75, 0.36, z], T(2.1));
        await c.until(() => F.all(2), 2.5);
      } else await P.fly([4.05, 1.55, z], [5.2, 1.5, z], T(1.7));
      snd.fx('door');
      await c.tween(T(0.8), k => this.innerDoor(1 - k));
      if (F) {
        F.at = 2;
        await c.wait(0.35 + 0.55 * F.n);
      }
      ui.say('Letting the air out.', 2.4);
      snd.fx('vent');
      snd.space('out', 3.2);
      this.amber = 1;
      let p = 0;
      await c.tween(
        T(2.7),
        (k, t) => {
          S.amber.value = 2.4 * (0.25 + 0.75 * Math.max(0, Math.sin(t * 6.3)));
          if (t * 1.0 > p) {
            p++;
            snd.fx('pip');
          }
        },
        ease.line,
      );
      S.amber.value = 0;
      ui.say(first ? "Quiet, isn't it?" : '', 2.6);
      const slide = k => this.outerDoor(k);
      snd.fx('door');
      P.area = 'out';
      this.exp = 2.3;
      if (F) {
        F.at = 3;
        P.fly([3.5, 1.4, z], [7.4, 0.55, z], T(1.3));
      }
      await c.tween(T(1.3), slide, ease.line);
      const w = this.outside;
      w.hello?.();
      if (F) {
        F.at = 4;
        await c.until(() => F.all(3), 3.2);
        await P.fly([5.95, 1.55, z], [8.6, 0.1, z - 1], T(1.6), { ease: ease.soft });
        F.at = 5;
      } else await P.fly([5.95, 1.55, z], [16, 1.9, z + 0.4], T(1.6), { ease: ease.soft });
      await P.fly([6.62, 1.55, z - 0.05], [2.6, 2.1, -14], T(2.1), { fov: this.fit(60) });
      c.tween(0.9, k => slide(1 - k), ease.line);
      if (first) await c.wait(0.4);
      P.area = 'out';
      P.stand(6.62, z - 0.05, 'out');
      P.face([2.6, 2.1, -14], true);
    });
    h.parts.helmet.visible = false;
    this.innerDoor(0);
    this.outerDoor(0);
    S.amber.value = 0;
    this.snd.space('out', 0.3);
    this.pets?.end();
    P.fovT = this.fit(56);
    this.mode('walk', first ? 'One sixth of your weight. Try a jump.' : '');
    this.outside.arrived?.();
  }
  async goIn() {
    if (this.cine.busy || this.P.area !== 'out') return;
    const P = this.P,
      h = this.sc.house,
      S = this.sc.S,
      snd = this.snd,
      z = H.door.z,
      c = this.cine;
    this.shut();
    this.outside.quit?.();
    const near = Math.hypot(P.pos.x - 6.4, P.pos.z - z) < 7;
    await c.play(async () => {
      this.mode('cine');
      P.mode = 'cine';
      if (P.calm || !near) {
        await this.blink(async () => {
          P.stand(1.6, 2.7, 'room');
          P.face([0, 1.5, -2], true);
          this.inAir();
          this.pets?.put();
        });
        return;
      }
      const slide = k => this.outerDoor(k),
        F = this.pets?.start('filmIn', [1.7, 2.75], [0, 1.6, -2]);
      await P.fly([6.5, 1.55, z], F ? [4.3, 0.75, z] : [5.1, 1.5, z], 1.1);
      snd.fx('door');
      await c.tween(0.8, slide, ease.line);
      if (F) {
        F.at = 1;
        await c.until(() => F.all(2), 3.2);
        await P.fly([4.5, 1.3, z], [3.3, 0.36, z], 1.2);
      } else await P.fly([4.1, 1.55, z], [3.0, 1.5, z], 1.2);
      await c.tween(0.6, k => slide(1 - k), ease.line);
      snd.space('room', 1.6);
      snd.fx('vent');
      await c.tween(
        1.3,
        (k, t) => {
          S.amber.value = 2.2 * Math.max(0, Math.sin(t * 7));
        },
        ease.line,
      );
      S.amber.value = 0;
      if (F) {
        F.at = 2;
        await c.wait(0.3 + 0.45 * F.n);
      }
      snd.fx('door');
      await c.tween(0.7, k => this.innerDoor(k));
      this.exp = 1.5;
      P.area = 'room';
      if (F) F.at = 3;
      this.pets?.hello([1.7, 2.75], [0, 1.6, -2]);
      await P.fly([1.7, 1.55, 2.75], [0, 1.6, -2], 1.7);
      await c.tween(0.5, k => this.innerDoor(1 - k));
      P.stand(1.7, 2.75, 'room');
    });
    this.innerDoor(0);
    this.outerDoor(0);
    S.amber.value = 0;
    this.inAir();
    this.pets?.end();
    P.fovT = this.fit(56);
    this.mode('walk');
  }
  event(k, v) {
    const S = this.snd,
      out = this.P.area === 'out';
    if (k === 'step') S.fx('step', v);
    if (k === 'jump') {
      S.fx('jump');
      if (!this.jumped) {
        this.jumped = 1;
        this.ui.cls('quiet', true);
      }
    }
    if (k === 'land') {
      S.fx(v.soft ? 'bed' : 'land');
      if (out && v.h > 2.45) this.done('jump', `${v.h.toFixed(2)} m`);
    }
    this.outside?.event?.(k, v);
  }
  // ---- one picture
  step(dt) {
    // some browsers round their clock. when no time has passed since the last picture, nothing moves, and nothing is divided by it
    if (!(dt > 0)) return;
    this.time += dt;
    this.ill = false;
    const { P, sc } = this;
    this.safe('pad', () => this.pad?.(), true);
    this.safe('film', () => this.cine.step(dt));
    // a film broke off, and nobody brought you back
    if (!this.cine.busy && !this.cine.list.length && (this.m === 'cine' || (this.m === 'walk' && P.mode === 'cine'))) this.ill = true;
    this.safe('walk', () => {
      P.step(dt);
      const { x, y, z } = sc.cam.position;
      if (!Number.isFinite(x + y + z + P.yaw + P.pitch + P.fov)) throw new Error('nobody can be here: ' + [x, y, z, P.yaw, P.pitch, P.fov]);
    });
    this.safe('room', () => this.inside.step(dt, this.time));
    this.safe('yard', () => this.outside.step(dt, this.time));
    this.safe('pets', () => this.pets?.step(dt), true);
    this.safe('you', () => this.you?.step(P, dt, this.body()), true);
    this.safe('sound', () => this.snd.tick(), true);
    this.safe('eyes', () => this.eyes(dt));
    this.safe('things', () => this.see());
    this.safe('dot', () => this.dot());
    if (this.laptop.on) this.safe('laptop', () => this.laptop.lay());
    this.safe('signs', () => this.ui.place(this.spots, sc.cam, this.W, this.H, dt));
  }
  // one part of the Moon. a mistake in it is told, but not in every picture, and the other parts go on.
  // extra: without this one it is still the Moon. when another one fails again and again, the page starts afresh (entry.js)
  safe(name, part, extra) {
    try {
      part();
    } catch (e) {
      if (!extra) this.ill = true;
      const n = (this.told[name] = (this.told[name] || 0) + 1);
      if (n < 4) tell(e);
    }
  }
  // your eyes get used to the dark, and to the light
  eyes(dt) {
    const n = this.sc.night,
      goal = this.expWant ?? (this.P.area === 'out' ? 1.03 + 0.55 * n : 1.06 + (1 - this.inside.k) * (0.55 + 0.55 * n));
    this.exp += (goal - this.exp) * (1 - Math.exp(-dt * (goal > this.exp ? 0.9 : 1.7)));
    this.sc.exposure = this.exp;
  }
  // which things can be seen from here?
  see() {
    const c = this.sc.cam.position,
      room = this.P.area !== 'out';
    for (const s of this.spots) {
      if (s.area === 'sky') continue;
      const at = (this.m === 'walk' || s.in === this.m) && !s.off && (s.area === 'room') === room && where(s);
      s.seen = !!at && Math.hypot(at[0] - c.x, at[1] - c.y, at[2] - c.z) < (s.near || 30) && this.clear(c, at, s);
    }
  }
  // while the mouse is your head: what is in the middle of the picture?
  dot() {
    this.mouse.step();
    if (!this.mouse.on) return;
    // something is open, or the mouse has another job here
    if (this.ui.isOpen || !['walk', 'drive', 'cine'].includes(this.m)) this.mouse.give();
    else this.aim(this.m === 'walk' ? this.hit(this.W / 2, this.H / 2) || this.ui.words(this.W / 2, this.H / 2) : null);
  }
  // inside: the Earth is only seen through the window. outside: not through the house
  clear(c, at, s) {
    if (s.area === 'room') {
      if (s.id !== 'earth' && !s.glass) return true;
      const t = (-1.15 - c.z) / (at[2] - c.z);
      if (t < 0) return false;
      return Math.hypot(c.x + (at[0] - c.x) * t, c.y + (at[1] - c.y) * t - H.cy) < H.R - 0.1;
    }
    if (s.id === 'door2') return true;
    const dx = at[0] - c.x,
      dy = at[1] - c.y,
      dz = at[2] - c.z;
    for (const [x0, x1, z0, z1, y1] of [
      [-3.1, 3.1, -1.3, 4.9, 3.6],
      [3.1, 5.1, 2.0, 3.8, 2.4],
    ]) {
      let a = 0,
        b = 1;
      for (const [o, d, l, h] of [
        [c.x, dx, x0, x1],
        [c.z, dz, z0, z1],
        [c.y, dy, -9, y1],
      ]) {
        if (Math.abs(d) < 1e-6) {
          if (o < l || o > h) {
            a = 2;
            break;
          }
          continue;
        }
        const p = (l - o) / d,
          q = (h - o) / d;
        a = Math.max(a, Math.min(p, q));
        b = Math.min(b, Math.max(p, q));
      }
      if (a < b && a < 0.98) return false;
    }
    return true;
  }
  ready() {
    this.sc.shadowAt = null;
    this.sc.indoors = this.P.area === 'room' || this.m === 'scope';
    this.safe('fur', () => this.pets?.draw(), true);
  }
  draw() {
    this.ready();
    this.sc.draw(this.time);
  }
  touchPad() {
    const s = $('#stick'),
      i = s.firstElementChild,
      P = this.P;
    let id = null;
    const put = e => {
      const r = s.getBoundingClientRect(),
        x = (e.clientX - r.left - r.width / 2) / (r.width / 2),
        y = (e.clientY - r.top - r.height / 2) / (r.height / 2),
        n = Math.max(1, Math.hypot(x, y));
      P.joy = [x / n, y / n];
      i.style.transform = `translate(${(x / n) * 34}px,${(y / n) * 34}px)`;
    };
    s.addEventListener('pointerdown', e => {
      id = e.pointerId;
      try {
        s.setPointerCapture(id);
      } catch {
        /* the finger is already gone */
      }
      put(e);
      this.moved();
    });
    s.addEventListener('pointermove', e => e.pointerId === id && put(e));
    const end = e => {
      if (e.pointerId !== id) return;
      id = null;
      P.joy = [0, 0];
      i.style.transform = '';
    };
    s.addEventListener('pointerup', end);
    s.addEventListener('pointercancel', end);
    const h = $('#hop');
    h.addEventListener('pointerdown', e => {
      e.preventDefault();
      try {
        h.setPointerCapture(e.pointerId);
      } catch {
        /* the finger is already gone */
      }
      this.space(true);
    });
    const up = () => this.space(false);
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  }
  photo() {
    this.outside.photo();
  }
}
