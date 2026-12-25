// Things in the room: what you can click, and what moves.
import * as THREE from 'three';
import { TOOLS, FIX, TODO } from './data.js';
import { Bot } from './bot.js';
import { P as PANEL } from './panels.js';
import { RECORDS } from './sound.js';
import { store, esc } from './ui.js';
import { ease } from './cine.js';
import { wrap } from './moves.js';
const PI = Math.PI,
  V = (...q) => new THREE.Vector3(...q);
export const taipei = (o = { hour: '2-digit', minute: '2-digit', hour12: false }) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', ...o }).format(new Date());
export class Indoors {
  constructor(a) {
    this.a = a;
    const h = (this.h = a.sc.house);
    this.how = new Bot(h, 'how', -0.98, 0.862, -0.64, 0.38, 0.235);
    this.lights = true;
    this.k = 1;
    this.spin = 0;
    this.arm = 0;
    this.eggA = [0, 0];
    this.snowT = 9;
    this.pourT = 9;
    const room = (id, at, label, act, o = {}) => ({ id, at, label, act, area: 'room', r: 0.16, near: 9, far: 9, ...o });
    const plate =
      (id, view, panel, o = {}) =>
      () =>
        a.visit(view, () => ({ id, ...panel(), ...o }));
    this.view = {
      laptop: { p: [-0.06, 1.24, 0.22], at: [-0.1, 0.98, -0.7], fov: 42 },
      note: { p: [0.42, 1.42, -0.06], at: [0.5, 0.87, -0.62], fov: 40 },
      sticky: { p: [0.27, 1.28, -0.04], at: [0.27, 0.87, -0.47], fov: 34 },
      how: { p: [-0.78, 1.06, -0.06], at: [-0.98, 0.97, -0.64], fov: 34 },
      garden: { p: [-1.39, 1.45, 2.95], at: [-1.39, 1.16, 4.08], fov: 48 },
      certs: { p: [0.92, 1.75, 2.75], at: [0.92, 1.86, 4.33], fov: 44 },
      books: { p: [-1.72, 1.62, 0.1], at: [-2.2, 1.55, -0.96], fov: 48 },
      rack: { p: [0.98, 0.72, 0.42], at: [1.18, 0.3, -0.55], fov: 40 },
      record: { p: [0.47, 1.34, 3.1], at: [0.5, 0.74, 4.05], fov: 48 },
    };
    this.spots = [
      room(
        'laptop',
        [-0.1, 1.12, -0.72],
        'Things I made',
        plate('things', this.view.laptop, PANEL.things, { ready: b => a.term.mount(b.querySelector('#term')) }),
        { star: 0.1 },
      ),
      room('note', [0.5, 0.9, -0.6], "Questions that won't leave me alone", () => this.questions(), { star: 0.05 }),
      room(
        'how',
        [-0.98, 1.09, -0.64],
        'My AI crew',
        () => {
          this.how.do('hop', 0.9);
          a.snd.fx('hello', { low: 1 });
          a.visit(this.view.how, () => ({ id: 'crew', ...PANEL.crew() }));
        },
        { star: 0.06 },
      ),
      room('sticky', [0.27, 0.88, -0.46], 'Read me', () => a.todo(), { r: 0.07 }),
      room('globe', [0.93, 0.96, -0.8], 'Shake me', () => this.shake(), { r: 0.09 }),
      room(
        'lantern',
        [1.42, 1.06, -0.8],
        () => (this.lights ? 'Lights off' : 'Lights on'),
        () => this.light(),
        { r: 0.14 },
      ),
      room('knock', [0.55, 1.62, -1.2], 'Knock on the glass', () => this.knock(), { r: 0.2, dot: true }),
      room(
        'rack',
        [1.18, 0.42, -0.5],
        'A very small data centre',
        plate('rack', this.view.rack, () => this.rack(), {
          ready: b => {
            a.term.mount(b.querySelector('#term'));
            if (!this.racked) {
              this.racked = 1;
              a.term.run('kubectl get pods');
            }
          },
        }),
        { r: 0.24, dot: true },
      ),
      room(
        'books',
        [-2.18, 1.66, -0.86],
        'How this place was made',
        plate('books', this.view.books, () => PANEL.books(a.sc.sky.st.n)),
        { r: 0.4 },
      ),
      room('egg', [1.98, 1.16, 0.22], 'Sit down', () => this.sit(), { r: 0.5 }),
      room('kettle', [2.6, 1.1, 1.02], 'Make tea', () => this.tea(), { r: 0.16 }),
      room('door', [2.84, 1.3, 2.92], 'Go outside', () => a.goOut(), { r: 0.55, star: 0.04 }),
      room('helmet', [2.7, 1.6, 2.1], 'Helmet', () => a.goOut(), { r: 0.2, dot: true }),
      room(
        'switch',
        [2.9, 1.16, 2.13],
        () => (this.lights ? 'Lights off' : 'Lights on'),
        () => this.light(),
        { r: 0.08, dot: true },
      ),
      room(
        'clock',
        [1.92, 2.05, 4.3],
        () => `${taipei()} in Taipei`,
        () => {
          a.ui.say(
            `It is ${taipei({ weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false })} in Taipei. One day here lasts 29.5 of theirs.`,
            6,
          );
        },
        { r: 0.17 },
      ),
      room('certs', [0.92, 1.8, 4.3], 'Three finished courses', plate('certs', this.view.certs, PANEL.certs), { r: 0.5 }),
      room('chart', [0.92, 2.52, 4.3], 'Not mapped yet', () => a.chart(), { r: 0.5 }),
      room(
        'record',
        [0.465, 0.8, 4.05],
        () => (a.snd.track < 0 ? 'Put on a record' : 'Next record'),
        () => this.record(),
        { r: 0.24 },
      ),
      ...TOOLS.map((t, i) => room('skill' + i, [[-1.95, -1.39, -0.83][i], 1.36, 4.06], t.name, () => this.skill(i), { r: 0.18 })),
      room('bed', [-2.3, 0.78, 1.6], 'Sleep until the light changes', () => this.sleep(), { r: 0.7 }),
      {
        id: 'earth',
        area: 'room',
        label: "Taiwan, where I'm from",
        pos: () => a.taiwan(),
        act: () => a.home(),
        r: 0,
        near: 1e9,
        far: 1e9,
        star: 0.03,
      },
      // the wheel stands right in the middle of the window
      {
        id: 'towheel',
        area: 'room',
        glass: true,
        dot: true,
        get off() {
          return a.W < a.H;
        },
        label: 'Take the wheel<b>Kubernetes, played with small houses</b>',
        pos: () => a.outside.helm.hub.toArray(),
        act: () => a.place('helm'),
        r: 0,
        near: 1e9,
        far: 0,
      },
    ];
    // the live screen of the laptop
    const c = (this.scr = document.createElement('canvas'));
    c.width = 640;
    c.height = 400;
    this.scrT = new THREE.CanvasTexture(c);
    this.scrT.colorSpace = THREE.SRGBColorSpace;
    this.scrT.anisotropy = 8;
    if (h.mats.mac) h.mats.mac.uniforms.map.value = this.scrT;
    this.lines = [
      ['c', '$ whoami'],
      ['w', 'yu-ting pan'],
      ['c', '$ ls curious/'],
      ['k', 'networks  kubernetes'],
      ['k', 'ai-agents  ???'],
      ['c', '$ '],
    ];
    this.screen();
    // snow in the glass ball, tea in the air
    const n = 70,
      g = new THREE.BufferGeometry();
    this.fl = new Float32Array(n * 3);
    this.fv = Array.from({ length: n }, () => ({
      a: Math.random() * 7,
      r: Math.random() ** 0.5 * 0.042,
      y: Math.random() * 0.08,
      s: 0.5 + Math.random(),
    }));
    g.setAttribute('position', new THREE.BufferAttribute(this.fl, 3));
    const dots = (geo, size, col) => {
      const m = new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
          uniforms: { warm: a.sc.S.warm, px: a.sc.sky.px },
          transparent: true,
          depthWrite: false,
          vertexShader: `uniform float px; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=${size.toFixed(4)}*900.*px*projectionMatrix[1][1]/max(-m.z,.05); }`,
          fragmentShader: `uniform float warm; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(${col}*(.35+.65*warm),(1.-smoothstep(.3,.5,d))); }`,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 2;
      a.sc.scene.add(m);
      return m;
    };
    this.snow = dots(g, 0.0022, 'vec3(.95,.97,1.)');
    const k = 40,
      tg = new THREE.BufferGeometry();
    this.td = new Float32Array(k * 3).fill(-9);
    tg.setAttribute('position', new THREE.BufferAttribute(this.td, 3));
    this.tea2 = dots(tg, 0.0075, 'vec3(.55,.30,.12)');
    this.how.put();
    this.clock();
  }
  screen(lines = this.lines, cur = true) {
    const c = this.scr,
      g = c.getContext('2d');
    g.fillStyle = '#0b1220';
    g.fillRect(0, 0, c.width, c.height);
    g.font = '34px BM, monospace';
    g.textBaseline = 'top';
    const L = lines.slice(-8);
    L.forEach(([k, t], i) => {
      g.fillStyle = { c: '#6fc3ff', w: '#f4f7fb', k: '#ffcf7a' }[k] || '#d5deea';
      if (k === 'w') g.font = 'bold 36px BM, monospace';
      else g.font = '34px BM, monospace';
      g.fillText(t.slice(0, 31), 26, 24 + i * 45);
    });
    if (cur) {
      const l = L[L.length - 1];
      g.fillStyle = '#ffcf7a';
      g.fillRect(26 + Math.min(31, l[1].length) * 20.6, 26 + (L.length - 1) * 45, 18, 32);
    }
    this.scrT.needsUpdate = true;
  }
  clock() {
    const h = this.h,
      [hh, mm] = taipei().split(':').map(Number);
    h.turn('min', [0, 0, (mm / 60) * 2 * PI]);
    h.turn('hour', [0, 0, (((hh % 12) + mm / 60) / 12) * 2 * PI]);
  }
  questions() {
    const a = this.a;
    a.visit(this.view.note, () => ({
      id: 'questions',
      ...PANEL.questions(store.get('ask', '')),
      ready: b => {
        b.querySelector('#askf').onsubmit = e => {
          e.preventDefault();
          const v = b.querySelector('#ask').value.trim();
          store.set('ask', v);
          b.querySelector('#askok').textContent = v ? 'Kept. The flag is ready, outside at the end of the lamps.' : 'Empty again.';
          a.outside?.flagText(v);
          a.snd.fx('win');
        };
      },
    }));
  }
  skill(i) {
    const a = this.a,
      x = [-1.95, -1.39, -0.83][i];
    a.visit({ p: [x + 0.02, 1.34, 3.18], at: [x, 1.18, 4.08], fov: 42 }, () => ({ id: 'skill', ...PANEL.skill(TOOLS[i]) }));
  }
  rack() {
    this.a.outside.helm.up1 = 0;
    const b = c =>
      `<li><button type="button" data-do="run" data-arg="${c[0]}"><i></i><span><code>${c[0]}</code><small>${c[1]}</small></span></button></li>`;
    return {
      title: 'A very small data centre',
      lead: 'It has one job: it looks after the small houses outside. You can see them through the window.',
      html: `<div class="term" id="term"></div><ul class="rows" style="margin-top:16px">${[
        ['kubectl scale deploy home --replicas=5', 'Say how many you want'],
        ['kubectl delete pod --all', 'Be mean, and then look out of the window'],
        ['kubectl rollout restart deploy home', 'New ones for all, and somebody is always at home'],
        ['kubeadm init --patches patches/', 'What my own fix in Kubernetes is about'],
      ]
        .map(b)
        .join(
          '',
        )}</ul><p><button class="act" type="button" data-do="place" data-arg="helm">Take the wheel outside</button><button class="act b" type="button" data-do="fix" data-arg="kubeadm">The fix</button></p>`,
    };
  }
  light(v = !this.lights) {
    this.lights = v;
    this.a.snd.fx('switch');
    if (!v) this.a.ui.say('Look up. Your eyes need a moment.', 4);
  }
  shake() {
    this.snowT = 0;
    this.a.snd.fx('shake');
    this.a.ui.say('Taiwan, in a glass ball. It never snows in Taipei, except in here.', 5);
  }
  knock() {
    const a = this.a;
    a.snd.fx('knock');
    a.ui.say('Knock, knock.', 2);
    a.outside?.knock();
    a.secret('wave');
  }
  tea() {
    if (this.pourT < 6) return;
    this.pourT = 0;
    this.a.snd.fx('pour');
    this.a.ui.say('Everything weighs one sixth here. Even tea takes its time.', 6);
  }
  record(i = (this.a.snd.track + 1) % RECORDS.length) {
    const s = this.a.snd;
    if (!s.on) this.a.sound(true);
    s.play(i);
    this.a.ui.say(`♪ ${RECORDS[i].name}`, 4);
    this.a.done('music', RECORDS[i].name);
  }
  async sit() {
    const a = this.a,
      P = a.P;
    await a.cine.play(async () => {
      a.ui.close();
      a.snd.fx('click');
      P.mode = 'cine';
      await P.fly([1.3, 1.42, 0.72], [2.1, 1.1, 0], 0.9, { ease: ease.in });
      const E = [2.02, 1.36, 0.02];
      // out of the open side of the egg, over the whole room
      await P.fly(E, [-0.86, 1.02, 0.85], 1.5, { ease: ease.out, fov: 60 });
      P.mode = 'seat';
      P.seat = { kind: 'egg', at: E, t: 0 };
      P.range = [P.yaw, P.pitch, 1.5, 0.8];
    });
    a.mode('egg', 'Nothing to do here. That is the point.');
  }
  // you in the hanging chair: it looks across the room, and the boots touch the floor (suit.js)
  body() {
    const e = this.a.P.eye,
      y = 1.85;
    return {
      M: new THREE.Matrix4().makeRotationY(y).setPosition(e.x, 0, e.z),
      eye: [0, e.y, 0],
      feet: [
        [-0.13, 0.15, -0.46],
        [0.13, 0.15, -0.5],
      ],
      hands: [V(-0.17, 0.76, -0.3), V(0.17, 0.76, -0.32)],
      yaw: wrap(this.a.P.yaw - y),
      up: this.a.P.pitch,
      toe: 0,
    };
  }
  async sleep() {
    const a = this.a,
      P = a.P,
      sc = a.sc;
    await a.cine.play(async () => {
      a.ui.close();
      P.mode = 'cine';
      await P.fly([-1.55, 1.2, 1.35], [-2.4, 0.8, 1.0], 0.9, { ease: ease.in });
      await P.fly([-2.28, 1.02, 0.98], [-0.6, 1.9, -2.6], 1.3, { ease: ease.out, fov: 62 });
      const from = a.sunWant,
        to = from < -0.2 ? 0 : from < 0.2 ? 0.72 : -0.72,
        was = this.lights;
      a.ui.say(to === 0 ? 'Good night. It lasts two weeks here.' : 'Morning is coming, slowly.', 5);
      if (to === 0) this.lights = false;
      if (to === -0.72) {
        await a.sunTo(1, 1.6);
        a.sunAt(-1);
        await a.sunTo(to, 1.8);
      } else await a.sunTo(to, 5.5);
      if (to !== 0) this.lights = was || true;
      await a.cine.wait(P.calm ? 0.1 : 1.4);
      await P.fly([-1.5, 1.55, 1.5], [0, 1.7, -2], 1.6);
      P.stand(-1.5, 1.5, 'room');
    });
    a.mode('walk');
  }
  // the task with the dark: lights off, and really look out for a moment
  dark(dt) {
    const P = this.a.P;
    if (this.lights || this.a.doneList.dark || P.area !== 'room' || this.a.m === 'cine') {
      this.darkT = 0;
      return;
    }
    const [y, p] = P.angles([0, 1.9, -1.2]),
      w = P.yaw - y,
      off = Math.abs(w - 2 * Math.PI * Math.round(w / (2 * Math.PI)));
    this.darkT = off < 0.55 && Math.abs(P.pitch - p) < 0.5 ? (this.darkT || 0) + dt : 0;
    if (this.darkT > 3) this.a.done('dark', 'You saw the stars from the desk');
  }
  step(dt, t) {
    this.dark(dt);
    const a = this.a,
      h = this.h,
      sc = a.sc;
    this.k += ((this.lights ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (this.lights ? 9 : 3.2)));
    sc.warm = Math.max(0, this.k - 0.004) + 0.012;
    if (Math.abs(this.k - (this.pk ?? -1)) > 0.08) {
      this.pk = this.k;
      sc.probeIn.again();
    }
    // record
    const on = a.snd.track >= 0;
    this.spin += dt * 3.49 * (this.sp = (this.sp || 0) + ((on ? 1 : 0) - (this.sp || 0)) * (1 - Math.exp(-dt * 2)));
    this.arm += ((on ? 1 : 0) - this.arm) * (1 - Math.exp(-dt * 3));
    h.turn('disc', [0, -this.spin, 0]);
    h.turn('arm', [0, this.arm * 0.42, 0]);
    // the chair hangs, so it moves
    const s = a.P.seat?.kind === 'egg' ? 1 : 0.25;
    this.eggS = (this.eggS || 0.25) + (s - (this.eggS || 0.25)) * dt * 0.6;
    const w = Math.sqrt(a.P.g / 2.3),
      am = a.P.calm ? 0 : this.eggS;
    this.eggA = [Math.sin(t * w) * 0.045 * am, Math.sin(t * w * 0.81 + 1) * 0.035 * am];
    h.turn('egg', [this.eggA[0], 0, this.eggA[1]]);
    if (a.P.mode === 'seat' && s === 1) {
      const q = a.P.seat;
      q.t += dt;
      a.P.eye.set(q.at[0] - this.eggA[1] * -2.0, q.at[1], q.at[2] - this.eggA[0] * 2.0);
      if (q.t > 10 && !q.ok) {
        q.ok = 1;
        a.done('sit', 'Ten seconds of nothing');
      }
    }
    // the small blue robot watches you, or your pointer
    const b = this.how,
      c = a.P.cam.position;
    b.idle(dt, t);
    if (!(b.act?.name === 'nod')) b.lookAt(c, dt);
    const up = b.acting(dt, a.P.g);
    b.y = 0.862 + Math.min(0.3, up * 0.5);
    b.put();
    if (this.snowT < 14 || !this.snowed) {
      this.snowed = 1;
      this.snowT += dt;
      const k = Math.max(0, 1 - this.snowT / 13);
      this.fv.forEach((f, i) => {
        f.y -= dt * 0.01 * f.s;
        if (f.y < 0) f.y = k > 0.05 ? 0.07 + Math.random() * 0.025 : 0;
        const q = Math.min(f.r, Math.sqrt(Math.max(0, 0.05 ** 2 - (f.y - 0.037) ** 2))),
          an = f.a + this.snowT * 0.5 * f.s * k;
        this.fl[i * 3] = 0.93 + Math.cos(an) * q;
        this.fl[i * 3 + 1] = 0.862 + 0.048 + f.y;
        this.fl[i * 3 + 2] = -0.8 + Math.sin(an) * q;
      });
      this.snow.geometry.attributes.position.needsUpdate = true;
      const sh = this.snowT < 0.7 && !a.P.calm ? Math.sin(this.snowT * 34) * 0.1 * (1 - this.snowT / 0.7) : 0;
      h.turn('globe', [0, 0, sh], [0, this.snowT < 0.7 ? Math.sin((this.snowT / 0.7) * PI) * 0.05 : 0, 0]);
    }
    if (this.pourT < 7) {
      this.pourT += dt;
      const T = this.pourT,
        ti = ease.soft(Math.min(1, Math.max(0, Math.min(T / 0.7, (4.4 - T) / 0.7))));
      h.turn(
        'kettle',
        [-0.3 * ti * 0.54, 0, -0.3 * ti * 0.84].map(x => (a.P.calm ? 0 : x)),
      );
      for (let i = 0; i < 40; i++) {
        const q = T - 0.7 - i * 0.075,
          o = i * 3,
          y = 1.056 + 0.25 * q - 0.5 * Math.min(4, a.P.g) * q * q;
        if (q > 0 && y > 0.97) {
          this.td[o] = 2.547 - q * 0.215 + Math.sin(i * 9) * 0.0015;
          this.td[o + 1] = y;
          this.td[o + 2] = 1.133 + q * 0.335 + Math.cos(i * 7) * 0.0015;
        } else this.td[o + 1] = -9;
      }
      this.tea2.geometry.attributes.position.needsUpdate = true;
    }
    const m = Math.floor(t * 1.4);
    if (m !== this.bl) {
      this.bl = m;
      if (!a.term.busy) this.screen(this.lines, m % 2 === 0);
      if (m % 30 === 0) this.clock();
    }
  }
}
