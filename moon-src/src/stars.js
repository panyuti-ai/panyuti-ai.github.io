// Lying in the chair with the whole sky above you, and the telescope that looks home.
import * as THREE from 'three';
import SKY from '../data/sky.json';
import { PLACE } from './plan.js';
import { EARTH } from './sky.js';
import { ease } from './cine.js';
import { store, esc } from './ui.js';
import { taipei } from './indoors.js';
import { TALES } from './data.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI,
  R = PI / 180,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  dir = (a, e) => {
    const c = Math.cos((e * R) / 100);
    return V(Math.sin((a * R) / 100) * c, Math.sin((e * R) / 100), -Math.cos((a * R) / 100) * c);
  },
  sp = s => s.replace(/\u2005/g, ' ');
export const YEAR = () => {
  const d = new Date();
  return d.getUTCFullYear() + (d.getUTCMonth() + d.getUTCDate() / 31) / 12;
};
// where on Earth the Moon and the Sun stand straight above, right now (good to about half a degree)
export function overhead(d = new Date()) {
  const T = d / 864e5 + 2440587.5 - 2451545,
    C = T / 36525,
    s = x => Math.sin(x * R),
    e = 23.439 * R,
    g = 357.529 + 0.98560028 * T,
    ls = (280.459 + 0.98564736 * T + 1.915 * s(g) + 0.02 * s(2 * g)) * R,
    st = 280.46061837 + 360.98564736629 * T;
  const L =
      (218.32 +
        481267.881 * C +
        6.29 * s(135 + 477198.87 * C) -
        1.27 * s(259.3 - 413335.36 * C) +
        0.66 * s(235.7 + 890534.22 * C) +
        0.21 * s(269.9 + 954397.74 * C) -
        0.19 * s(357.5 + 35999.05 * C) -
        0.11 * s(186.5 + 966404.03 * C)) *
      R,
    B =
      (5.13 * s(93.3 + 483202.02 * C) + 0.28 * s(228.2 + 960400.89 * C) - 0.28 * s(318.3 + 6003.15 * C) - 0.17 * s(217.6 - 407332.21 * C)) *
      R;
  const eq = (l, b) => {
    const x = Math.cos(b) * Math.cos(l),
      y = Math.cos(e) * Math.cos(b) * Math.sin(l) - Math.sin(e) * Math.sin(b),
      z = Math.sin(e) * Math.cos(b) * Math.sin(l) + Math.cos(e) * Math.sin(b),
      lon = Math.atan2(y, x) - st * R;
    return [lon - 2 * PI * Math.round(lon / 2 / PI), Math.asin(z)];
  };
  return { moon: eq(L, B), sun: eq(ls, 0) };
}
export class Stars {
  constructor(o) {
    this.o = o;
    const a = (this.a = o.a),
      sc = (this.sc = o.sc),
      st = (this.st = sc.sky.st);
    this.star = i => V(st.d[i * 3], st.d[i * 3 + 1], st.d[i * 3 + 2]);
    this.names = true;
    this.k = 0;
    const { name, pts } = store.get('star', {});
    this.own = name && Array.isArray(pts) && pts.length && pts.every(i => st.m[i] !== undefined) ? { name, pts } : null;
    this.draw = null;
    // all lines as thin glowing ribbons
    const seg = [];
    SKY.con.forEach((c, id) => {
      for (const l of c.l) for (let i = 2; i < l.length; i += 2) seg.push([dir(l[i - 2], l[i - 1]), dir(l[i], l[i + 1]), id]);
    });
    const make = (n, U, frag) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('da', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('db', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('id', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
      g.instanceCount = 0;
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: U,
          transparent: true,
          depthWrite: false,
          depthTest: true,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: `attribute vec3 da,db; attribute float id; uniform vec2 res; uniform float wide,cut; varying float vY,vI,vX; void main(){ vY=position.y; vX=position.x; vI=id; float L=acos(clamp(dot(da,db),-1.,1.)), t=min(cut/max(L,.0005),.38); vec3 a=mix(da,db,t), b=mix(da,db,1.-t); mat4 M=projectionMatrix*mat4(mat3(viewMatrix)); vec4 A=M*vec4(a*900.,1.), B=M*vec4(b*900.,1.); if(A.w<=0.||B.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } vec2 p=A.xy/A.w*res, q=B.xy/B.w*res, d=normalize(q-p+1e-5), s=vec2(-d.y,d.x); gl_Position=vec4((mix(p,q,position.x)+s*position.y*wide)/res,.99999,1.); }`,
          fragmentShader: `uniform float hot,kAll,hotK; varying float vY,vI,vX; void main(){ ${frag} }`,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = -8.5;
      m.visible = false;
      sc.sky.group.add(m);
      return m;
    };
    const res = { value: new THREE.Vector2(800, 450) };
    this.u = { res, wide: { value: 2.2 }, cut: { value: 0.01 }, hot: { value: -1 }, kAll: { value: 0 }, hotK: { value: 0 } };
    this.lines = make(
      seg.length,
      this.u,
      'float h=abs(vI-hot)<.5?hotK:0.; float e=exp(-vY*vY*4.5); gl_FragColor=vec4((vec3(.30,.48,.80)*.34+vec3(1.,.84,.56)*1.1*h)*e*kAll,1.);',
    );
    this.fill(this.lines, seg);
    this.u2 = { ...this.u, wide: { value: 3 }, cut: { value: 0.006 }, kAll: { value: 1 } };
    this.mine = make(260, this.u2, 'float e=exp(-vY*vY*4.); gl_FragColor=vec4((vI<.5?vec3(1.,.72,.30):vec3(.45,.80,1.))*e*1.5*kAll,1.);');
    this.redraw();
    const con = SKY.con.map((c, i) => {
        const p = dir(c.c[0], c.c[1]);
        return {
          id: 'con' + i,
          area: 'sky',
          con: i,
          p,
          el: c.c[1] / 100,
          label: `${sp(c.la)}<b>${c.zh}</b>`,
          act: () => this.tale(i),
          star: 0.02,
          r: 0,
        };
      }),
      nam = SKY.named.map(([i, n, c, ly]) => ({
        id: 'star' + i,
        area: 'sky',
        p: this.star(i),
        i,
        mag: st.m[i],
        label: `${n}<b>${ly} light-years</b>`,
        act: () => this.about(i, n, ly),
        star: 0.05,
        r: 0,
      }));
    for (const s of [...con, ...nam])
      s.pos = () => {
        const e = sc.cam.position;
        return [e.x + s.p.x * 900, e.y + s.p.y * 900, e.z + s.p.z * 900];
      };
    this.con = con;
    this.nam = nam;
    this.mark = { id: 'born', area: 'sky', label: '', star: 0.5, r: 0, act: () => this.birth(), p: null, pos: con[0].pos };
    this.mark.pos = () => {
      const e = sc.cam.position,
        p = this.mark.p;
      return p && [e.x + p.x * 900, e.y + p.y * 900, e.z + p.z * 900];
    };
    this.mineTag = {
      id: 'mine',
      area: 'sky',
      label: () => (this.own ? `${esc(this.own.name)}<b>yours</b>` : ''),
      star: 0.3,
      r: 0,
      act: () => this.sing(),
      pos: () => {
        if (!this.own) return null;
        const c = V();
        for (const i of this.own.pts) c.add(this.star(i));
        c.normalize();
        const e = sc.cam.position;
        return [e.x + c.x * 900, e.y + c.y * 900 - 60, e.z + c.z * 900];
      },
    };
    this.tw = {
      id: 'tw',
      area: 'sky',
      label: () => `Taiwan<b>${taipei()}</b>`,
      star: 1,
      r: 0,
      act: () => this.closer(),
      pos: () => a.taiwan(),
    };
    this.spots = [...con, ...nam, this.mark, this.mineTag, this.tw];
    const [x, z] = PLACE.chair,
      y = sc.ter.height(x, z),
      r = 0.1;
    this.lie = [x + Math.sin(r) * 0.7, y + 1.2, z + Math.cos(r) * 0.7];
    this.side = [x - 1.05, y + 1.5, z + 1.2];
    const [sx, sz] = PLACE.scope;
    this.eyep = [sx + 0.1, sc.ter.height(sx, sz) + 1.42, sz + 0.72];
  }
  fill(m, seg) {
    const g = m.geometry,
      a = g.attributes.da,
      b = g.attributes.db,
      c = g.attributes.id;
    seg.slice(0, a.count).forEach(([p, q, i], k) => {
      a.setXYZ(k, p.x, p.y, p.z);
      b.setXYZ(k, q.x, q.y, q.z);
      c.setX(k, i);
    });
    g.instanceCount = Math.min(seg.length, a.count);
    a.needsUpdate = b.needsUpdate = c.needsUpdate = true;
  }
  // the visitor's own lines, the ring around the birthday star
  redraw() {
    const s = [],
      chain = (p, id) => {
        for (let i = 1; i < p.length; i++) if (p[i] !== p[i - 1]) s.push([this.star(p[i - 1]), this.star(p[i]), id]);
      },
      ring = (c, r, id) => {
        const u = V(0, 1, 0).cross(c).normalize(),
          w = c.clone().cross(u);
        let was = null;
        for (let i = 0; i <= 28; i++) {
          const a = (i / 28) * 2 * PI,
            p = c
              .clone()
              .addScaledVector(u, Math.cos(a) * r)
              .addScaledVector(w, Math.sin(a) * r)
              .normalize();
          if (was) s.push([was, p, id]);
          was = p;
        }
      };
    if (this.own && !this.draw) chain(this.own.pts, 0);
    if (this.draw) {
      chain(this.draw, 0);
      if (this.draw.length) ring(this.star(this.draw[this.draw.length - 1]), 0.008, 0);
    }
    if (this.mark?.p) ring(this.mark.p, 0.014, 1);
    this.fill(this.mine, s);
    this.mine.visible = s.length > 0;
  }
  size(W, H, dpr) {
    this.u.res.value.set((W * dpr) / 2, (H * dpr) / 2);
    this.u.wide.value = 2.3 * dpr;
    this.u2.wide.value = 3.0 * dpr;
  }
  // ---- lie down
  async enter(then) {
    const a = this.a,
      P = a.P,
      sc = this.sc;
    if (a.cine.busy) return;
    this.was = this.was ?? a.sunWant;
    await a.cine.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      await P.fly(this.side, [this.lie[0], this.lie[1] - 0.3, this.lie[2] - 0.8], 1.0, { ease: ease.in });
      const d = Math.abs(sc.t) > 0.16 ? a.sunTo(Math.sign(this.was) * 0.1, 5.0) : 0;
      a.ui.say('The sun goes down, just for you.', 4);
      await P.fly(this.lie, null, 2.4, { dir: [0.12, 0.66], fov: a.fit(64), ease: ease.out });
      await (a.cine.fast ? d : 0);
    });
    P.mode = 'seat';
    P.range = null;
    a.mode('star');
    this.on = true;
    a.expWant = 1.5;
    this.t = 0;
    if (then) then();
  }
  async leave() {
    const a = this.a,
      P = a.P,
      sc = this.sc;
    a.ui.say('');
    if (this.scope) return this.unscope();
    this.on = false;
    this.draw = null;
    this.redraw();
    a.expWant = undefined;
    const to = this.was ?? -0.72;
    this.was = undefined;
    await a.cine.play(async () => {
      P.mode = 'cine';
      a.sunTo(to, 3.4);
      await P.fly(this.side, null, 1.5, { dir: [P.yaw, 0.02], fov: a.fit(56) });
      P.stand(this.side[0], this.side[2], 'out');
    });
    a.mode('walk');
  }
  quit() {
    if (this.a.cine.stop('globe') && !this.scope) this.real(0);
    this.a.cine.stop('zoom');
    if (this.on) {
      this.on = false;
      this.draw = null;
      this.redraw();
      this.a.sunAt(this.was ?? -0.72);
      this.was = undefined;
      this.a.expWant = undefined;
    }
    if (this.scope) {
      this.scope = false;
      this.a.P.near = 0;
      this.a.P.zoom = 1;
      this.mask.style.opacity = 0;
      this.real(0);
      this.a.expWant = undefined;
    }
  }
  tale(i) {
    this.sel = i;
    this.selT = 9;
    const c = SKY.con[i];
    this.a.snd.fx('star', { n: 64 + ((i * 5) % 19) });
    this.a.ui.say(TALES[c.id] || `${sp(c.la)}, the ${sp(c.en)}. ${c.zh}.`, 9);
  }
  about(i, n, ly) {
    const y = YEAR() - ly;
    this.a.snd.fx('star', { n: 72 + (i % 5) * 2 });
    this.a.ui.say(
      y > 0
        ? `The light you see now left ${n} ${ly < 1500 ? `in the year ${Math.floor(y)}` : 'long ago'}.`
        : `This light left ${n} about ${Math.round(ly / 100) * 100} years ago.`,
      8,
    );
  }
  // the star whose light is as old as you
  birth(y0) {
    const a = this.a,
      now = YEAR(),
      show = y => {
        const t = now - y - 0.5,
          q = SKY.near.reduce((b, s) => (Math.abs(s[1] - t) < Math.abs(b[1] - t) ? s : b)),
          ok = Math.abs(q[1] - t) < 1.6;
        if (y > now || y < 1932)
          return [null, y > now ? 'That is still to come.' : 'I only know the stars up to 96 light-years. Try a later year.'];
        if (!ok && t < 11.4)
          return [
            null,
            `No star that you can see from here is that close. The nearest of them is 61 Cygni: its light left in ${Math.floor(now - 11.37)}.`,
          ];
        return [
          q,
          `<b>${q[2]}</b> is ${q[1].toFixed(1)} light-years away. The light you see now left it in ${Math.floor(now - q[1])}, around the time you were born. It was on its way all your life, and it arrives now.`,
        ];
      };
    a.ui.open(
      'Light as old as you',
      `<p>Every star shows you its past. Which one shows you the year you were born?</p><form class="field" id="byf" novalidate><input id="by" type="number" inputmode="numeric" min="1932" max="2026" placeholder="Year, like 2001" aria-label="The year you were born"><button class="act" style="margin:0">Find it</button></form><p id="bo" role="status"></p><p class="fine">Distances from the Hipparcos satellite.</p>`,
      {
        id: 'birth',
        focus: '#by',
        ready: b => {
          b.querySelector('#byf').onsubmit = e => {
            e.preventDefault();
            const y = +b.querySelector('#by').value;
            if (!y) return;
            const [q, t] = show(y);
            b.querySelector('#bo').innerHTML = t;
            if (q) {
              this.mark.p = this.star(q[0]);
              this.mark.label = `${q[2]}<b>its light left in ${Math.floor(now - q[1])}</b>`;
              this.redraw();
              const [yw, pt] = a.P.angles(this.mark.p.clone().multiplyScalar(900).add(a.P.eye).toArray()),
                r = a.ui.panel.getBoundingClientRect(),
                f = Math.tan((a.P.fovT * R) / 2);
              if (r.width < a.W * 0.9)
                a.P.yawT =
                  a.P.yaw + ((yw - a.P.yaw + 9 * PI) % (2 * PI)) - PI - Math.atan(((f * a.W) / a.H) * 0.4) / Math.max(0.3, Math.cos(pt));
              else a.P.yawT = a.P.yaw + ((yw - a.P.yaw + 9 * PI) % (2 * PI)) - PI;
              a.P.pitchT = pt - (r.width > a.W * 0.9 ? Math.atan(f * 0.5) : 0);
              a.snd.fx('win');
              a.done('birth', q[2]);
            }
          };
        },
      },
    );
  }
  // ---- your own constellation
  start() {
    this.draw = [];
    this.a.ui.close();
    this.redraw();
    this.a.mode('star');
    this.a.ui.say(this.a.ui.touch ? 'Tap a star, then the next one.' : '', 5);
  }
  tap(x, y) {
    if (this.scope) {
      if (this.sc.cam.fov < 9.5) this.closer();
      return true;
    }
    if (!this.draw) return this.on;
    const a = this.a,
      c = this.sc.cam,
      v = V();
    let b = -1,
      q = a.ui.touch ? 34 : 24;
    const lim = 4.6 + (64 - c.fov) * 0.05;
    for (let i = 0; i < this.st.n; i++) {
      if (this.st.m[i] > lim) continue;
      v.set(this.st.d[i * 3], this.st.d[i * 3 + 1], this.st.d[i * 3 + 2]);
      if (v.y < 0.03 || v.dot(EARTH) > 0.986) continue;
      v.multiplyScalar(900).add(c.position).project(c);
      if (v.z > 1) continue;
      const d = Math.hypot((v.x * 0.5 + 0.5) * a.W - x, (-v.y * 0.5 + 0.5) * a.H - y) + this.st.m[i] * 1.6;
      if (d < q) {
        q = d;
        b = i;
      }
    }
    if (b >= 0 && this.draw[this.draw.length - 1] !== b && this.draw.length < 40) {
      this.draw.push(b);
      this.note(b);
      this.redraw();
      a.bar();
    }
    return true;
  }
  note(i) {
    const e = this.st.d[i * 3 + 1],
      S = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];
    this.a.snd.fx('star', { n: S[cl(Math.round(e * 14), 0, 13)] });
  }
  undo() {
    this.draw?.pop();
    this.redraw();
    this.a.bar();
  }
  finish() {
    const a = this.a,
      p = this.draw;
    if (!p || p.length < 2) {
      this.draw = null;
      this.redraw();
      a.mode('star');
      return;
    }
    a.ui.open(
      'What is it called?',
      `<form class="field" id="nf"><input id="nn" maxlength="28" placeholder="The Unfinished Question" aria-label="Name of your constellation"><button class="act" style="margin:0">Put it up there</button></form><p class="fine">${p.length} stars. It stays in this browser and will be in your sky the next time.</p>`,
      {
        id: 'name',
        focus: '#nn',
        ready: b => {
          b.querySelector('#nf').onsubmit = e => {
            e.preventDefault();
            const n = b.querySelector('#nn').value.trim() || 'The Unfinished Question';
            this.own = { name: n, pts: p };
            store.set('star', this.own);
            this.draw = null;
            this.redraw();
            a.ui.close();
            a.mode('star');
            a.done('star', n);
            this.sing();
          };
        },
      },
    );
  }
  // play it as a melody
  async sing() {
    if (!this.own || this.singing) return;
    this.singing = 1;
    for (const i of this.own.pts) {
      this.note(i);
      this.flash = { p: this.star(i), t: 0 };
      await new Promise(r => setTimeout(r, 330));
    }
    this.singing = 0;
  }
  // ---- the telescope: the real Earth of this minute
  async look() {
    const a = this.a,
      P = a.P,
      sky = this.sc.sky;
    if (a.cine.busy) return;
    this.mask ??= (() => {
      const m = document.createElement('div');
      m.style.cssText =
        'position:absolute;inset:0;opacity:0;transition:opacity .5s;pointer-events:none;background:radial-gradient(circle at 50% 47%,transparent 0 40.5vmin,rgba(2,4,9,.55) 41.6vmin,#020409 43.4vmin)';
      a.ui.tagsEl.before(m);
      return m;
    })();
    this.big();
    await a.cine.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      await P.fly(
        [this.eyep[0], this.eyep[1], this.eyep[2] + 0.35],
        [this.eyep[0] + EARTH.x * 9, this.eyep[1] + EARTH.y * 9, this.eyep[2] + EARTH.z * 9],
        1.3,
      );
      P.fly(this.eyep, null, 0.8, { dir: P.angles([EARTH.x * 99, EARTH.y * 99, EARTH.z * 99], V()), fov: 27.5 });
      await a.cine.wait(0.35);
      this.mask.style.opacity = 1;
      await a.cine.wait(0.5);
      await a.cine.tween(1.6, k => this.real(k), undefined, 'globe');
    });
    this.scope = true;
    this.outT = P.area;
    a.expWant = 1.0;
    P.mode = 'seat';
    P.range = [P.yaw, P.pitch, 0.165, 0.165];
    P.zoom = 1;
    P.near = 0.27;
    this.night = false;
    a.mode('scope');
    this.tell();
  }
  tell() {
    const t = overhead(),
      c = Math.sin(t.moon[1]) * Math.sin(23.7 * R) + Math.cos(t.moon[1]) * Math.cos(23.7 * R) * Math.cos(121 * R - t.moon[0]),
      s = Math.sin(t.sun[1]) * Math.sin(23.7 * R) + Math.cos(t.sun[1]) * Math.cos(23.7 * R) * Math.cos(121 * R - t.sun[0]);
    this.a.ui.say(
      `The side of the Earth that faces the Moon right now, with the real day and night. ${c > 0.12 ? `Taiwan is on it: ${s > 0 ? 'daylight' : 'night'}, ${taipei()}.` : 'Taiwan is on the other side at the moment.'} Only the clouds are from an old photo.`,
      14,
    );
  }
  // k: 0 the pretty Earth of the window, 1 the true one
  real(k) {
    const u = this.sc.sky.u,
      t = overhead(),
      a = [97 * R, 17 * R],
      w = x => x - 2 * PI * Math.round(x / 2 / PI);
    this.a0 = this.a0 || a;
    const m = t.moon,
      dl = t.sun[0] - m[0],
      L = V(
        Math.cos(t.sun[1]) * Math.sin(dl),
        Math.cos(m[1]) * Math.sin(t.sun[1]) - Math.sin(m[1]) * Math.cos(t.sun[1]) * Math.cos(dl),
        Math.sin(m[1]) * Math.sin(t.sun[1]) + Math.cos(m[1]) * Math.cos(t.sun[1]) * Math.cos(dl),
      );
    u.at.value.set(a[0] + w(m[0] - a[0]) * k, a[1] + (m[1] - a[1]) * k);
    u.earL.value.set(-0.8, 0.22, 0.4).normalize().lerp(L, k).normalize();
  }
  // turn to Taiwan at night
  over() {
    const u = this.sc.sky.u,
      a = this.a;
    this.night = !this.night;
    const at = u.at.value.clone(),
      L = u.earL.value.clone(),
      g = [119 * R, 20 * R],
      L2 = V(0.86, 0.1, -0.42).normalize(),
      w = x => x - 2 * PI * Math.round(x / 2 / PI);
    a.cine.stop('zoom');
    a.P.zoom = 1;
    a.P.face([a.P.eye.x + EARTH.x * 900, a.P.eye.y + EARTH.y * 900, a.P.eye.z + EARTH.z * 900]);
    if (!this.night) {
      a.cine.tween(
        1.8,
        k => {
          this.real(1);
          u.at.value.set(at.x + w(u.at.value.x - at.x) * k, at.y + (u.at.value.y - at.y) * k);
          u.earL.value.copy(L.clone().lerp(u.earL.value, k).normalize());
        },
        undefined,
        'globe',
      );
      this.a.P.fovT = 27.5;
    } else {
      a.cine.tween(
        2.2,
        k => {
          u.at.value.set(at.x + w(g[0] - at.x) * k, at.y + (g[1] - at.y) * k);
          u.earL.value.copy(L).lerp(L2, k).normalize();
        },
        undefined,
        'globe',
      );
      a.P.fovT = 17;
      a.ui.say('Night over Taiwan. Somewhere in those lights is home.', 7);
    }
    a.bar();
  }
  closer() {
    const a = this.a,
      P = a.P,
      z0 = P.zoom,
      near = P.fovT * z0 > 10;
    if (near) P.face(a.taiwan());
    a.snd.fx('star', { n: near ? 76 : 69 });
    a.cine.tween(
      P.calm ? 0.01 : 1.5,
      k => {
        P.zoom = z0 + ((near ? 7.6 / P.fovT : 1) - z0) * k;
        if (near) {
          P.face(a.taiwan());
          P.fov = P.fovT * P.zoom;
        }
      },
      undefined,
      'zoom',
    );
    a.ui.say(
      near
        ? this.night
          ? 'The bright line on the left side of the island: that is where most people live.'
          : `Taiwan, ${taipei()}. Somewhere down there is home.`
        : '',
      7,
    );
  }
  async unscope() {
    const a = this.a,
      P = a.P,
      u = this.sc.sky.u,
      at = u.at.value.clone(),
      L = u.earL.value.clone();
    this.scope = false;
    P.zoom = 1;
    P.near = 0;
    this.mask.style.opacity = 0;
    a.expWant = undefined;
    await a.cine.play(async () => {
      P.mode = 'cine';
      a.cine.tween(
        0.7,
        k => {
          u.at.value.lerpVectors(at, new THREE.Vector2(97 * R, 17 * R), k);
          u.earL.value
            .copy(L)
            .lerp(V(-0.8, 0.22, 0.4).normalize(), k)
            .normalize();
        },
        undefined,
        'globe',
      );
      await P.fly([this.eyep[0], this.eyep[1] + 0.1, this.eyep[2] + 0.8], null, 1.0, { dir: [P.yaw, 0.05], fov: a.fit(56) });
      P.stand(this.eyep[0], this.eyep[2] + 0.8, 'out');
    });
    a.mode('walk');
  }
  // sharper pictures of the Earth, only fetched when somebody looks
  async big() {
    if (this.bigOk) return;
    this.bigOk = 1;
    const f = this.a.o.big;
    if (!f) return;
    try {
      const [d, n] = await f(),
        u = this.sc.sky.u,
        swap = (k, i) => {
          const t = u[k].value.clone();
          t.image = i;
          t.source = new THREE.TextureSource(i);
          t.anisotropy = 8;
          t.needsUpdate = true;
          u[k].value = t;
        };
      swap('day', d);
      swap('extra', n);
    } catch {
      /* the small ones are fine, too */
    }
  }
  step(dt) {
    const a = this.a,
      P = a.P,
      on = this.on,
      want = on && this.names && !this.draw ? 1 : on ? 0.45 : 0;
    this.k += (want - this.k) * (1 - Math.exp(-dt * 1.6));
    this.u.kAll.value = this.k;
    this.lines.visible = this.k > 0.01;
    this.u2.kAll.value = on ? 1.2 : 0.1 + 0.55 * this.sc.night;
    const c = this.sc.cam,
      f = c.getWorldDirection(V());
    if (on) {
      let b = -1,
        q = Math.cos(0.24);
      for (const s of this.con) {
        const d = s.p.dot(f);
        if (d > q) {
          q = d;
          b = s.con;
        }
      }
      if (this.selT > 0) {
        this.selT -= dt;
        b = this.sel;
      }
      const h = this.u.hot.value;
      if (b !== h) {
        this.u.hotK.value -= dt * 4;
        if (this.u.hotK.value <= 0 || h < 0) {
          this.u.hot.value = b;
          this.u.hotK.value = 0;
        }
      } else this.u.hotK.value = Math.min(1, this.u.hotK.value + dt * 2.2);
    }
    if (this.flash) {
      this.flash.t += dt;
      this.o.spark.on = Math.max(0, 1 - this.flash.t / 0.5);
      const e = c.position;
      this.o.spark.p.set(e.x, e.y, e.z).addScaledVector(this.flash.p, 700);
      if (this.flash.t > 0.5) {
        this.flash = null;
        this.o.spark.on = 0;
      }
    }
    const show = on && !a.cine.busy,
      lim = 1.75 + Math.max(0, 62 - c.fov) * 0.055,
      half = Math.cos(Math.min(1.2, c.fov * R * 0.8));
    for (const s of this.con) s.seen = show && this.names && !this.draw && s.el > 4 && s.p.dot(f) > half;
    for (const s of this.nam) s.seen = show && this.names && !this.draw && s.mag < lim && s.p.dot(f) > half;
    this.mark.seen = show && !!this.mark.p && !this.draw;
    this.mineTag.seen = show && !!this.own && !this.draw;
    this.tw.seen = this.scope && !a.cine.busy && P.fov > 9.5 && this.vis();
    this.sc.sky.u.lampK.value = this.scope ? cl(7.5 * (P.fov / 27.5) ** 1.35, 1.7, 7.5) : 7.5;
    if (on && !P.held && !a.ui.isOpen) {
      P.yawT = P.yawT;
      const k = P.keys;
      P.yawT += ((k.l || k.tl ? 1 : 0) - (k.r || k.tr ? 1 : 0) - P.joy[0]) * dt * 0.9;
      P.pitchT = cl(P.pitchT + ((k.f ? 1 : 0) - (k.b ? 1 : 0) - P.joy[1]) * dt * 0.7, -0.1, 1.52);
    }
  }
  // is Taiwan on this side?
  vis() {
    const u = this.sc.sky.u.at.value,
      c = Math.sin(u.y) * Math.sin(23.7 * R) + Math.cos(u.y) * Math.cos(23.7 * R) * Math.cos(121 * R - u.x);
    return c > 0.1;
  }
  bar(m, snd) {
    if (m === 'scope') return [['quit', 'Step back', 'main'], ['over', this.night ? 'The Earth right now' : 'Night over Taiwan'], snd];
    if (this.draw)
      return [
        ['finish', this.draw.length > 1 ? 'Give it a name' : 'Stop', 'main'],
        ['undo', 'Undo'],
      ];
    return [
      ['quit', 'Get up', 'main'],
      ['birth', 'Light as old as you'],
      ['names', 'Names', this.names],
      ['drawstar', this.own ? 'Draw a new one' : 'Draw your own stars'],
      ['photo', 'Postcard'],
      snd,
    ];
  }
}
