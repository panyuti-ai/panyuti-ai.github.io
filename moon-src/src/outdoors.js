// Everything outside the door.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLACE, H, DUCKY } from './plan.js';
import { Dust, Glows, Trail, Fire } from './dust.js';
import { Rover } from './rover.js';
import { Golf, Drop } from './games.js';
import { Helm } from './helm.js';
import { Stars } from './stars.js';
import { Why } from './why.js';
import { Small } from './stage.js';
import { field, flagPic, WAIT as FIELD } from './field.js';
import { EARTH } from './sky.js';
import { edge } from './ground.js';
import { store, esc } from './ui.js';
import { ease } from './cine.js';
import { wrap } from './moves.js';
import { P as PANEL } from './panels.js';
import { LAMPS, MAIL, DUCK, NAME, WAIT, sum } from './data.js';
import { taipei } from './indoors.js';
import { CAST } from './light.js';
import { postcard } from './postcard.js';
import { drawMap } from './map.js';
import { base } from './land.js';
import { skins } from './skins.js';
import { txt, pic } from './kit.js';
import { NOISE, MAPS, LIGHT } from './gl.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  G = H.ground,
  R = Math.random;
export class Outdoors {
  constructor(a) {
    this.a = a;
    const sc = (this.sc = a.sc);
    this.Y = sc.yard;
    this.h = (x, z) => sc.ter.height(x, z);
    this.dust = new Dust(sc, a.o.dust || 1300);
    this.glows = new Glows(sc);
    this.spark = this.glows.add(V(0, -90, 0), [1.4, 1.2, 0.8], 0.1, 0.03);
    this.spark.on = 0;
    this.click = this.glows.add(V(0, -90, 0), [0.5, 0.8, 1.3], 0.1, 0.006);
    this.click.on = 0;
    this.trail = new Trail(sc);
    this.sparks = new Fire(sc);
    this.flashes = [];
    this.beam = new Trail(sc, [0.45, 0.95, 1.9], 0.006, 60);
    this.rover = new Rover(a, this.dust);
    this.golf = new Golf(this);
    this.golf.on = null;
    this.golf.put();
    this.drop = new Drop(this);
    this.why = new Why(this);
    this.stars = new Stars(this);
    this.un = sc.un;
    this.grow = new Map();
    this.cells = 0;
    this.asked = {};
    this.extra = [];
    this.boards();
    this.unknown();
    this.ship = null;
    this.flame();
    this.helm = new Helm(this);
    this.make();
    this.size();
  }
  size() {
    this.stars.size(this.a.W, this.a.H, this.a.dpr);
    this.wu.res.value.set((this.a.W * this.a.dpr) / 2, (this.a.H * this.a.dpr) / 2);
    this.wu.wide.value = 1.7 * this.a.dpr;
  }
  // the names on the lamps of the path
  boards() {
    const n = LAMPS.length,
      w = skins(base(3, n > 12 ? 2048 : 1024));
    w.pivot = {};
    this.sc.lampAt.forEach((l, i) => {
      const f = LAMPS[i];
      w.at(l.x, l.y - 0.02, l.z, l.ry, () => {
        const uv = pic(w, 300, 158, (g, A, B) => {
          g.fillStyle = '#f6e7cc';
          g.fillRect(0, 0, A, B);
          txt(g, f.name, A / 2, 56, 52, '#2b1a0e', { f: 'HEAD', w: 700, max: A - 30 });
          txt(g, f.pr, A / 2, 104, 30, '#7d5232', { max: A - 30 });
          txt(g, f.wait ? 'in review' : 'solved', A / 2, 136, 20, f.wait ? '#c9482a' : '#2f6b46', { f: 'HEAD', w: 700 });
        });
        for (const s of [0, PI])
          w.at(0.23, 1.07, 0, s, () => w.card('patchm', 0, 0, 0.0106, 0.33, 0.174, { nu: 4, nv: 3, tint: '#ffffff', uv }));
      });
    });
    const s = new Small(w, null, this.sc.S, { name: 'boards', out: 1 });
    this.sc.scene.add(s.group);
  }
  // ---- the part that nobody has drawn yet
  unknown() {
    const S = this.sc.S,
      u = this.un,
      f = (this.f = new Small(field(), this.a.assets.lights.field, S, { name: 'field', out: 1, grow: 1 }));
    this.sc.scene.add(f.group);
    this.items = {};
    const parts = { swing: ['swing', 'seat'], door: ['door', 'leaf'], dome: ['dome'] };
    let id = 0;
    const seg = [];
    for (const [n, q] of Object.entries(FIELD)) {
      const x = u.x + q.at[0],
        z = u.z + q.at[1],
        y = this.h(x, z),
        M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q.ry, 0)), V(1, 1, 1)),
        pv = f.w.pivot[n],
        o = (this.items[n] = {
          n,
          x,
          y,
          z,
          ry: q.ry,
          h: q.h,
          r: q.r,
          k: 0,
          id: id++,
          parts: parts[n],
          M: M.clone().multiply(new THREE.Matrix4().makeTranslation(-pv[0], 0, 0)),
          W: M,
        });
      for (const p of o.parts) {
        f.parts[p].matrix.copy(o.M);
        f.parts[p].matrixWorldNeedsUpdate = true;
        f.parts[p].visible = false;
      }
      for (const l of SKETCH[n]())
        for (let i = 1; i < l.length; i++) seg.push([V(...l[i - 1]).applyMatrix4(M), V(...l[i]).applyMatrix4(M), o.id]);
    }
    f.parts.flag.visible = false;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('da', new THREE.InstancedBufferAttribute(new Float32Array(seg.flatMap(s => s[0].toArray())), 3));
    g.setAttribute('db', new THREE.InstancedBufferAttribute(new Float32Array(seg.flatMap(s => s[1].toArray())), 3));
    g.setAttribute('id', new THREE.InstancedBufferAttribute(new Float32Array(seg.map(s => s[2])), 1));
    g.instanceCount = seg.length;
    this.wu = { res: { value: new THREE.Vector2(800, 450) }, wide: { value: 1.7 }, cuts: { value: [-1e6, -1e6, -1e6] }, time: S.time };
    const m = (this.wires = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.wu,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: `attribute vec3 da,db; attribute float id; uniform vec2 res; uniform float wide; uniform float cuts[3]; varying float vY,vH,vC,vD; void main(){ mat4 M=projectionMatrix*viewMatrix; vec4 A=M*vec4(da,1.), B=M*vec4(db,1.); vY=position.y; vec3 w=mix(da,db,position.x); vH=w.y; vC=id<.5?cuts[0]:id<1.5?cuts[1]:cuts[2]; vD=distance(w,cameraPosition); if(A.w<.05||B.w<.05){ gl_Position=vec4(2.,2.,2.,1.); return; } vec2 p=A.xy/A.w*res, q=B.xy/B.w*res, d=normalize(q-p+1e-5), s=vec2(-d.y,d.x); vec4 C=mix(A,B,position.x); gl_Position=vec4((mix(p,q,position.x)+s*position.y*wide+d*(position.x*2.-1.)*wide*.5)/res*C.w,C.zw); }`,
        fragmentShader: `uniform float time; varying float vY,vH,vC,vD; void main(){ if(vH<vC) discard; float e=exp(-vY*vY*3.)*(1.-smoothstep(70.,150.,vD)); gl_FragColor=vec4(vec3(.10,.42,1.)*(1.5+.5*sin(vH*3.-time*2.))*e,1.); }`,
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 4;
    this.sc.scene.add(m);
    const fl = store.spot('flag', 3);
    if (fl) this.setFlag(...fl);
    this.flagText(store.get('ask', ''));
    this.swingA = 0;
  }
  inField(x, z, m = 0) {
    return Math.hypot(x - this.un.x, z - this.un.z) < this.un.r * 0.97 - m;
  }
  paint(x, z, r) {
    const N = this.sc.builtN,
      u = this.un,
      k = N / (u.r * 2),
      cx = (x - u.x) * k + N / 2,
      cz = (z - u.z) * k + N / 2,
      q = Math.ceil(r * k),
      B = this.sc.built;
    for (let j = -q; j <= q; j++)
      for (let i = -q; i <= q; i++) {
        const X = Math.floor(cx) + i,
          Z = Math.floor(cz) + j;
        if (X < 0 || Z < 0 || X >= N || Z >= N) continue;
        const d = Math.hypot(X + 0.5 - cx, Z + 0.5 - cz) / k;
        if (d > r) continue;
        const c = Z * N + X;
        if (B[c] || this.grow.has(c)) continue;
        this.grow.set(c, -d * 80);
      }
  }
  build(dt) {
    if (!this.grow.size) return;
    const B = this.sc.built,
      N = this.sc.builtN,
      u = this.un,
      w = (u.r * 2) / N;
    for (const [c, v] of this.grow) {
      const n = v + dt * 420;
      if (v <= 0 && n > 0) {
        this.cells++;
        const x = u.x - u.r + ((c % N) + 0.5) * w,
          z = u.z - u.r + (((c / N) | 0) + 0.5) * w;
        if (this.inField(x, z) && R() < 0.8)
          this.dust.add(
            x + (R() - 0.5) * w,
            this.h(x, z) - 0.3,
            z + (R() - 0.5) * w,
            0,
            0.5 + R() * 0.7,
            0,
            0.026,
            1.3 + R() * 1.2,
            [0.25, 0.85, 2.0],
            -1e9,
            0,
          );
        if (this.cells % 5 === 0) this.a.snd.fx('grow');
      }
      if (n >= 255) {
        B[c] = 255;
        this.grow.delete(c);
      } else {
        if (n > 0) B[c] = n;
        this.grow.set(c, n);
      }
    }
    this.sc.builtT.needsUpdate = true;
  }
  flagText(t) {
    const c = flagPic(t || '?'),
      m = this.f.mats['flagm@flag'];
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    if (m) m.uniforms.map.value = tx;
  }
  setFlag(x, z, ry) {
    const g = this.f.parts.flag,
      y = this.h(x, z);
    g.visible = true;
    g.matrix
      .compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(1, 1, 1))
      .multiply(new THREE.Matrix4().makeTranslation(-this.f.w.pivot.flag[0], 0, 0));
    g.matrixWorldNeedsUpdate = true;
    this.flagAt = [x, y, z];
    const N = this.sc.builtN;
    this.paint(x, z, 7);
    if (!this.a.P?.started)
      for (const c of this.grow.keys()) {
        this.sc.built[c] = 255;
      }
    if (!this.a.P?.started) this.grow.clear();
    this.sc.builtT.needsUpdate = true;
  }
  plant() {
    const a = this.a,
      P = a.P,
      q = store.get('ask', '');
    if (!q && !this.noAsk) {
      this.noAsk = 1;
      a.ui.open(
        'What should be on your flag?',
        `<p>This place is empty. The best thing you can bring is a question.</p><form class="field" id="qf"><input id="qq" maxlength="60" placeholder="Why does…" aria-label="Your question"><button class="act" style="margin:0">Plant it</button></form><p class="fine">It stays in this browser. Leave it empty and there will be a question mark.</p>`,
        {
          id: 'plant',
          focus: '#qq',
          ready: b => {
            b.querySelector('#qf').onsubmit = e => {
              e.preventDefault();
              store.set('ask', b.querySelector('#qq').value.trim());
              a.ui.close();
              this.plant();
            };
          },
        },
      );
      return;
    }
    const x = P.pos.x - Math.sin(P.yaw) * 2.6 - Math.cos(P.yaw) * 0.7,
      z = P.pos.z - Math.cos(P.yaw) * 2.6 + Math.sin(P.yaw) * 0.7;
    this.flagText(q);
    this.setFlag(x, z, P.yaw);
    store.set('flag', [x, z, P.yaw]);
    this.noAsk = 0;
    a.snd.fx('plant');
    this.dust.puff(x, z, { n: 26, v: 0.9, up: 0.8 });
    this.why.cheer();
    a.ui.say('Now somebody has been here.', 5);
    a.bar();
  }
  // ---- fire under the rocket
  flame() {
    const [x, z] = PLACE.rocket,
      g = new THREE.CylinderGeometry(0.15, 1, 1, 28, 14, true);
    g.translate(0, -0.5, 0);
    const m = (this.fire = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { k: { value: 0 }, time: this.sc.S.time },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec3 vP; varying vec3 vN,vE; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vE=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: `${NOISE} uniform float k,time,hot; varying vec3 vP,vN,vE; void main(){ float d=-vP.y, n=fbm(vec2(atan(vP.x,vP.z)*2.2,d*5.-time*14.)); float f=pow(abs(dot(normalize(vN),vE)),1.6); vec3 c=mix(vec3(1.9,1.8,2.6),mix(vec3(4.2,1.8,.42),vec3(1.7,.32,.05),smoothstep(.2,.85,d)),smoothstep(.0,.14,d)); c=mix(c*1.25,vec3(2.6,2.9,4.2),hot); gl_FragColor=vec4(c*f*k*pow(max(1.-d,0.),1.5)*(.55+.9*n),1.); }`,
      }),
    ));
    m.position.set(x, G + 0.08 + 0.3, z);
    m.scale.set(0.75, 3.4, 0.75);
    m.visible = false;
    m.renderOrder = 6;
    m.frustumCulled = false;
    this.Y.parts.rocket.add(m);
    const hot = new THREE.Mesh(g, m.material.clone());
    hot.material.uniforms = { ...m.material.uniforms, hot: { value: 1 } };
    m.material.uniforms.hot = { value: 0 };
    hot.scale.set(0.42, 0.5, 0.42);
    hot.renderOrder = 7;
    hot.frustumCulled = false;
    m.add(hot);
  }
  viewRocket() {
    const [x, z] = PLACE.rocket,
      y = this.h(x, z);
    return { p: [x - 2.6, y + 1.5, z + 5.6], at: [x, y + 1.75, z], fov: 52 };
  }
  async send(text) {
    const a = this.a,
      P = a.P,
      S = this.sc.S,
      Y = this.Y,
      [x, z] = PLACE.rocket,
      dy = this.sc.dy.rocket || 0,
      v = this.viewRocket(),
      y0 = this.h(x, z);
    if (a.cine.busy) return;
    a.shut();
    this.quit();
    const c = a.cine;
    await c.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      const far = P.area !== 'out' || P.eye.distanceTo(V(...v.p)) > 30,
        go = () => {
          P.area = 'out';
          a.noAir();
          P.eye.set(...v.p);
          const q = P.angles(v.at, P.eye);
          P.yaw = P.yawT = q[0];
          P.pitch = P.pitchT = q[1];
          P.fov = P.fovT = a.fit(56);
          this.ship = null;
          Y.turn('rocket', [0, 0, 0], [0, dy, 0]);
          a.ui.cls('out', true);
        };
      if (far) await a.blink(go);
      else await P.fly(v.p, v.at, 1.2);
      for (const n of [3, 2, 1]) {
        a.ui.say(String(n), 1.2);
        a.snd.fx('count');
        await c.wait(0.75);
      }
      a.ui.say('Lift-off', 2);
      a.snd.fx('count', { last: 1 });
      a.snd.fx('rocket');
      this.fire.visible = true;
      const ship = (this.ship = { up: 1, pos: V(x, y0 + 2, z) }),
        lamp = { p: V(x, y0 + 0.5, z), c: V(1, 0.58, 0.26), k: 0 };
      this.extra.push(lamp);
      const E = EARTH,
        look = V(x, y0 + 1.75, z),
        dot = this.glows.add(ship.pos, [2.4, 1.6, 0.8], 0.5, 0.006);
      dot.on = 0;
      let last = 0;
      await c.tween(
        P.calm ? 6 : 9.5,
        (k, t) => {
          const dt = Math.min(0.05, Math.max(0, t - last));
          last = t;
          const b = Math.min(1, t / 0.9),
            u = Math.max(0, t - 0.9),
            h = 0.42 * u * u * (1 + u * 0.3 + u * u * 0.05),
            tl = cl((u - 2.2) / 4, 0, 1),
            ts = tl * tl * (3 - 2 * tl),
            sh = u < 0.6 ? (R() - 0.5) * 0.02 * b : 0;
          this.fire.material.uniforms.k.value = b * (t < 9 ? 1 : 0);
          this.fire.scale.set(
            0.5 + 0.5 * b + Math.min(2, h * 0.03),
            1.2 + 2.6 * b + Math.min(9, h * 0.1),
            0.5 + 0.5 * b + Math.min(2, h * 0.03),
          );
          const off = h * ts * 1.6;
          ship.pos.set(x + E.x * off + sh, y0 + 1.6 + h, z + E.z * off + sh);
          Y.turn('rocket', [-ts * 0.85, 0, -ts * 0.1], [E.x * off + sh, dy + h, E.z * off + sh]);
          lamp.p.set(ship.pos.x, Math.max(y0 + 0.4, ship.pos.y - 1.6), ship.pos.z);
          lamp.k = b * 22 * (0.85 + 0.15 * R());
          dot.on = b * cl(h / 60, 0, 1);
          if (u < 3.6 && t < 9) {
            const nr = b * (1 - u / 3.6),
              n = Math.round(nr * 820 * dt + R()),
              l = this.dust.light(x - 2, z + 3);
            for (let i = 0; i < n; i++) {
              const a1 = R() * 6.283,
                e1 = 0.04 + R() * R() * 0.4,
                v1 = 4.5 + R() * 9,
                q1 = 1.7 + R() * 0.5,
                w1 = nr * R() * R(),
                cs = Math.cos(a1),
                sn = Math.sin(a1),
                vy = Math.sin(e1) * v1,
                vh = Math.cos(e1) * v1,
                T = (2 * vy) / P.g,
                px = x + cs * q1,
                pz = z + sn * q1;
              this.dust.add(
                px,
                y0 + 0.05,
                pz,
                cs * vh,
                vy,
                sn * vh,
                0.016 + R() * R() * 0.075,
                14,
                [l[0] + w1 * 1.5, l[1] + w1 * 0.72, l[2] + w1 * 0.26],
                this.h(px + cs * vh * T, pz + sn * vh * T),
              );
            }
          }
          look.lerp(ship.pos, 1 - Math.exp(-dt * 4));
          const q = P.angles(look.toArray());
          P.yaw = P.yawT = q[0];
          P.pitch = P.pitchT = q[1];
        },
        ease.line,
      );
      ship.up = 0;
      this.glows.remove(dot);
      this.extra.splice(this.extra.indexOf(lamp), 1);
      this.fire.visible = false;
      Y.parts.rocket.visible = false;
      const q = P.angles(v.at);
      await P.fly(v.p, null, 1.3, { dir: [q[0], q[1]], fov: a.fit(52) });
    });
    a.done('mail', 'It is flying');
    const t = text || 'Hi',
      body = encodeURIComponent(text || ''),
      href = `mailto:${MAIL}?subject=${encodeURIComponent('Hi from the Moon')}${text ? '&body=' + body : ''}`;
    this.msg = text;
    a.back1 = { x: v.p[0], z: v.p[2] };
    a.mode('panel');
    a.ui.open(
      text ? 'Your letter is in the air' : 'An empty rocket. Also a message.',
      `${text ? `<p style="font:21px/1.35 Hand,Kai;white-space:pre-wrap;overflow-wrap:anywhere;max-height:11em;overflow:auto">${esc(text)}</p>` : ''}<p>The rocket is only for show. A page cannot send mail by itself, so the last step is yours.</p><p><a class="act" href="${esc(href)}">Open it in my mail program</a><button class="act b" type="button" data-do="copymsg">${text ? 'Copy the text' : 'Copy the address'}</button></p><p class="fine">To <a href="mailto:${MAIL}">${MAIL}</a></p>`,
      { id: 'sent', close: s => s || a.leave() },
    );
    P.mode = 'seat';
    P.range = [P.yaw, P.pitch, 0.5, 0.35];
    setTimeout(() => {
      this.ship = null;
      Y.parts.rocket.visible = true;
      Y.turn('rocket', [0, 0, 0], [0, dy, 0]);
    }, 12000);
  }
  // ---- everything you can click
  make() {
    const a = this.a,
      sc = this.sc,
      h = this.h,
      out = (id, at, label, act, o = {}) => ({ id, at, label, act, area: 'out', r: 0.5, near: 26, far: 14, ...o }),
      P = PLACE,
      on = (k, y, dx = 0, dz = 0) => {
        const [x, z] = P[k];
        return [x + dx, h(x, z) + y, z + dz];
      };
    const s = (this.spots = [
      out('door2', [5.35, 1.5, 2.92], 'Go inside', () => a.goIn(), { r: 0.8, near: 22 }),
      out('chime', [5.98, 2.0, 3.9], 'A wind chime', () => a.ui.say('It has never made a sound. No air, no wind.', 5), {
        r: 0.25,
        near: 5,
        dot: true,
      }),
      out(
        'why',
        null,
        () => this.why.label(),
        () => this.why.ask(),
        { in: 'helm', r: 0.42, near: 24, pos: () => [this.why.x, this.why.y + (this.why.ride ? 0.95 : 1.05), this.why.z], star: 0.06 },
      ),
      ...sc.lampAt.map((l, i) =>
        out(
          'lamp' + (i + 1),
          [l.head.x, l.head.y, l.head.z],
          `${LAMPS[i].name}<b>${LAMPS[i].wait ? 'still in review' : 'solved'}</b>`,
          () => this.lamp(i),
          { r: 0.42, near: 25 },
        ),
      ),
      out('chair', on('chair', 0.85), 'Lie down and look up', () => this.stars.enter(), { r: 0.8, near: 24 }),
      out('scope', on('scope', 1.35), 'Look home', () => this.stars.look(), { r: 0.45, near: 20 }),
      out('rover', null, 'Drive', () => this.drive(), {
        r: 1.2,
        near: 34,
        pos: () => (this.rover.on ? null : [this.rover.x, this.rover.y + 1.35, this.rover.z]),
      }),
      out('golf', on('golf', 0.75), 'Hit a ball to the horizon', () => this.golf.enter(), { r: 0.9, near: 34 }),
      out('helm', on('helm', 1.3, 0, -0.12), 'Take the wheel', () => this.helm.enter(), { r: 0.6, near: 40, star: 0.05 }),
      ...this.helm.spots,
      out('stand', on('drop', 2.3), 'Hammer or feather?', () => this.fall(), { r: 0.8, near: 30 }),
      out('rocket', on('rocket', 2.5), 'Say hi', () => a.mail(), { r: 1.1, near: 60 }),
      out('dish', on('dish', 1.9), 'Ping the Earth', () => this.ping(), { r: 1.0, near: 32 }),
      out('solar', on('solar', 2.6), 'Move the sun', () => this.solar(), { r: 1.4, near: 26, dot: true }),
      out('plaque', on('plaque', 0.55), 'Read', () => this.read(), { r: 0.5, near: 12, dot: true }),
      out('duck', on('duck', 1.4), 'Explain it to me', () => this.duck(), { r: 1.0, near: 48 }),
      out('swing', null, 'Swing', () => this.sway(), {
        r: 0.8,
        near: 32,
        pos: () => (this.items.swing.k >= 1 && !this.swinging ? [this.items.swing.x, this.items.swing.y + 0.95, this.items.swing.z] : null),
      }),
      out('fdoor', null, 'Home', () => a.place('desk'), {
        r: 0.9,
        near: 32,
        pos: () => (this.items.door.k >= 1 ? [this.items.door.x, this.items.door.y + 1.3, this.items.door.z] : null),
      }),
      out('dome', null, 'The first tree', () => a.ui.say('Somebody has to be the first one to plant something.', 6), {
        r: 1.2,
        near: 24,
        pos: () => (this.items.dome.k >= 1 ? [this.items.dome.x, this.items.dome.y + 1.7, this.items.dome.z] : null),
      }),
      out(
        'flag',
        null,
        () => esc(store.get('ask', '')) || 'Your flag',
        () => this.plantAsk(),
        { r: 0.6, near: 40, pos: () => (this.flagAt ? [this.flagAt[0], this.flagAt[1] + 1.5, this.flagAt[2]] : null), dot: true },
      ),
      out('earth2', null, "Taiwan, where I'm from", () => a.home(), { r: 0, near: 1e9, far: 1e9, pos: () => a.taiwan(), dot: true }),
      ...this.stars.spots,
    ]);
    this.byId = Object.fromEntries(s.map(q => [q.id, q]));
  }
  plantAsk() {
    this.noAsk = 0;
    store.set('ask', '');
    this.plant();
  }
  viewHere() {
    return this.a.here();
  }
  lamp(i) {
    const a = this.a,
      l = this.sc.lampAt[i],
      P = a.P;
    if (P.area !== 'out') return this.place('lamp' + (i + 1));
    let n = [Math.sin(l.ry), Math.cos(l.ry)];
    if ((P.eye.x - l.x) * n[0] + (P.eye.z - l.z) * n[1] < 0) n = [-n[0], -n[1]];
    const b = l.board;
    a.visit({ p: [b.x + n[0] * 1.45, l.y + 1.52, b.z + n[1] * 1.45], at: [b.x, l.y + 1.3, b.z], fov: 50 }, () => {
      const p = PANEL.fix(LAMPS[i], { next: ((i + 1) % LAMPS.length) + 1 });
      return { id: 'fix', ...p };
    });
    a.lampOpen = i;
    this.asked[i] = 1;
  }
  drive() {
    const a = this.a,
      P = a.P,
      R0 = this.rover;
    if (a.cine.busy) return;
    a.cine
      .play(async () => {
        a.mode('cine');
        P.mode = 'cine';
        const e = R0.at(-1.5, 1.55, 0.3),
          l = R0.at(-0.3, 1.0, -0.4);
        await P.fly(e.toArray(), l.toArray(), 0.8, { ease: ease.in });
        const s = R0.at(-0.34, 1.46, 0.26),
          f = R0.at(-0.1, 1.1, -7);
        this.why.ride = true;
        await P.fly(s.toArray(), f.toArray(), 1.0, { ease: ease.out, fov: a.fit(64) });
      })
      .then(() => {
        R0.on = true;
        R0.seen = R0.yaw;
        P.mode = 'seat';
        P.range = null;
        P.area = 'out';
        a.mode('drive', a.ui.touch ? 'The joystick drives. The hills are ramps.' : '');
        if (!this.why.follow) this.why.follow = true;
        if (!this.drove) {
          this.drove = 1;
          this.why.say('Faster over the hills!', 6);
        }
      });
  }
  undrive() {
    const a = this.a,
      P = a.P,
      R0 = this.rover;
    R0.on = false;
    P.roll = 0;
    a.snd.motor(null);
    this.why.ride = false;
    const w = R0.at(1.7, 0, 0.4);
    this.why.x = w.x;
    this.why.z = w.z;
    this.why.y = this.h(w.x, w.z);
    this.why.legL = this.why.legR = 0;
    this.why.roll = 0;
    const e = R0.at(-1.75, 0, 0.2);
    a.cine
      .play(async () => {
        P.mode = 'cine';
        const y = P.floor(e.x, e.z, R0.y);
        await P.fly([e.x, y + 1.55, e.z], null, 0.9, { dir: [P.yaw, P.pitch], fov: a.fit(56) });
        P.stand(e.x, e.z, 'out');
      })
      .then(() => a.mode('walk'));
  }
  async fall(air) {
    const a = this.a;
    this.drop.up();
    if (a.ui.id !== 'drop' || !a.ui.isOpen) {
      await a.visit(this.drop.view, () => ({
        id: 'drop',
        title: 'Hammer or feather?',
        lead: 'Which one is down first?',
        html: `<p>In 1971 an Apollo 15 astronaut held a hammer and a feather, and let go of both.</p><p><button class="act" type="button" data-do="fall">Let go</button><button class="act b" type="button" data-do="fall" data-arg="air">Let go, with air</button></p><p id="fo" role="status"></p>`,
      }));
      return;
    }
    this.drop.go(air);
    const o = document.querySelector('#fo');
    if (o) o.textContent = '';
  }
  dropped(f) {
    const o = document.querySelector('#fo');
    if (o)
      o.innerHTML = f.air
        ? `Hammer ${f.done[0].toFixed(2)} s, feather ${f.done[1].toFixed(2)} s. The air was holding the feather, not its weight.`
        : `Both ${f.done[0].toFixed(2)} s. Hard to believe, so somebody had to test it. I like that: my ${sum('fix')} lines of fixes came with ${sum('test')} lines of tests.`;
    this.why.do(f.air ? 'nod' : 'hop', 1);
  }
  async ping() {
    const a = this.a,
      P = a.P,
      S = this.sc.S,
      [x, z] = PLACE.dish,
      y = this.h(x, z),
      c = a.cine;
    if (c.busy) return;
    await c.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      await P.fly([x - 3.1, y + 1.62, z + 4.4], [x - 1.7, y + 2.72, z - 6], 1.3, { fov: a.fit(54) });
      a.snd.fx('ping');
      S.ping.value = 4;
      const s = V(x, y + 2.45, z - 0.45),
        g = this.glows.add(s.clone(), [1.3, 2.1, 3.6], 0.16, 0.017),
        ring = this.glows.add(V(), [0.35, 0.7, 1.4], 1, 0.0);
      ring.on = 0;
      const fly = (k, t, back) => {
        const d = 0.3 * Math.exp((back ? 1 - k : k) * 7.6);
        g.p.copy(s).addScaledVector(EARTH, d);
        if (this.beam.k < 2 || back !== this.wasBack) {
          this.beam.clear();
          this.beam.add(g.p);
          this.beam.add(g.p);
          this.wasBack = back;
        }
        const j = this.beam.k - 2,
          lx = this.beam.a[j * 6] - g.p.x,
          ly = this.beam.a[j * 6 + 1] - g.p.y,
          lz = this.beam.a[j * 6 + 2] - g.p.z;
        if (Math.hypot(lx, ly, lz) > 0.35 + d * 0.1) this.beam.add(g.p);
        else this.beam.head(g.p);
        a.ui.meter(`${Math.round((back ? 1281.5 : 0) + t * 1000)} ms`, back ? 'on the way back' : 'on the way to the Earth');
      };
      await c.tween(
        1.2815,
        (k, t) => {
          S.ping.value = 4 - 3.4 * k;
          fly(k, t);
        },
        ease.line,
      );
      const f = P.eye;
      c.tween(
        0.9,
        k => {
          ring.on = 1 - k;
          ring.p.set(f.x + EARTH.x * 800, f.y + EARTH.y * 800, f.z + EARTH.z * 800);
          ring.s = 150 + 190 * k;
        },
        ease.out,
      );
      await c.tween(1.2815, (k, t) => fly(k, t, 1), ease.line);
      a.snd.fx('pong');
      S.ping.value = 4;
      this.glows.remove(g);
      c.tween(0.6, k => {
        this.beam.u.k.value = 1 - k;
      }).then(() => this.beam.clear());
      a.ui.meter('2563 ms', 'to the Earth and back, at the speed of light');
      c.tween(1.4, k => {
        S.ping.value = 4 - 3.65 * k;
      });
      a.done('ping', '2563 ms');
      this.why.do('hop', 1);
      await c.wait(3);
      this.glows.remove(ring);
      a.ui.meter();
      P.stand(x - 3.1, z + 4.4, 'out');
    });
    S.ping.value = 0.35;
    a.mode('walk');
  }
  solar() {
    const a = this.a,
      [x, z] = PLACE.solar,
      y = this.h(x, z);
    a.visit({ p: [x - 5.2, y + 1.7, z + 6.4], at: [x, y + 2.0, z], fov: 58 }, () => ({
      id: 'solar',
      title: 'The sun, by hand',
      lead: 'Outside, a day takes 29.5 Earth days. Here you can push it.',
      html: `<label class="vh" for="sun">Where the sun stands</label><input type="range" id="sun" min="-1" max="1" step="0.01"><p id="so" class="fine"></p><p>The panels stand upright, because up here in the north the sun never climbs high. They turn with it.</p>`,
      focus: '#sun',
      ready: b => {
        const s = b.querySelector('#sun'),
          t = () => {
            b.querySelector('#so').textContent =
              this.sc.el > 0
                ? `${this.sc.t < 0 ? 'Morning' : 'Evening'}, the sun is ${this.sc.el.toFixed(0)} degrees high.`
                : 'Night. Look at the stars.';
          };
        s.value = this.sc.t;
        t();
        s.oninput = () => {
          this.a.sunAt(+s.value);
          t();
        };
      },
    }));
  }
  read() {
    const a = this.a,
      P = a.P,
      [x, z] = PLACE.plaque,
      y = this.h(x, z),
      s = Math.sin(0.9),
      c = Math.cos(0.9);
    a.cine
      .play(async () => {
        a.mode('cine');
        P.mode = 'cine';
        await P.fly([x + s * 0.62, y + 1.12, z + c * 0.62], [x + s * 0.03, y + 0.36, z + c * 0.03], 1.2, { fov: 46 });
      })
      .then(() => {
        P.mode = 'seat';
        P.range = [P.yaw, P.pitch, 0.3, 0.3];
        a.mode('look');
      });
  }
  duck() {
    const a = this.a,
      [x, z] = PLACE.duck,
      y = this.h(x, z),
      s = Math.sin(DUCKY),
      c = Math.cos(DUCKY);
    this.dk = 0;
    this.squash = 1;
    a.snd.fx('quack');
    const show = () => {
      const i = this.dk,
        q = DUCK[i];
      return q
        ? {
            id: 'duck',
            title: q[0],
            lead: i ? '' : 'Say it out loud, or write it down. The duck has time.',
            html: `<form id="df"><div class="field"><textarea id="dt" placeholder="${q[1]}" aria-label="${q[0]}"></textarea></div><button class="act">${i < DUCK.length - 1 ? 'And then?' : 'Hm.'}</button></form><p class="fine">Question ${i + 1} of ${DUCK.length}. Nothing you write here goes anywhere.</p>`,
            focus: '#dt',
            ready: b => {
              b.querySelector('#df').onsubmit = e => {
                e.preventDefault();
                this.dk++;
                this.squash = 1;
                a.snd.fx('quack');
                const p = show();
                a.ui.open(p.title, p.html, { ...p, close: a.ui.onClose });
                if (!DUCK[this.dk]) a.secret('duck');
              };
            },
          }
        : {
            id: 'duck',
            title: 'Quack.',
            html: `<p>You found it, didn't you? Somewhere around the second question.</p><p>Many people who write software have a small rubber duck on the desk for this. There was room for a bigger one here.</p>`,
          };
    };
    a.visit({ p: [x + s * 3.3, y + 1.45, z + c * 3.3], at: [x, y + 1.0, z], fov: 50 }, show);
  }
  async sway() {
    const a = this.a,
      P = a.P,
      o = this.items.swing;
    if (a.cine.busy) return;
    await a.cine.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      await P.fly([o.x + 0.5, o.y + 1.5, o.z + 1.3], [o.x, o.y + 0.8, o.z], 0.9, { ease: ease.in });
      this.swinging = true;
      this.swingT = 0;
      this.sa = 0;
      this.sv = 0;
      const e = this.seatEye();
      await P.fly(e.toArray(), [o.x + 2, o.y + 5, o.z - 30], 1.1, { ease: ease.out, fov: a.fit(66) });
    });
    P.mode = 'seat';
    P.range = null;
    this.sv = 0.16;
    a.mode('swing', a.ui.touch ? 'Hold a finger on the sky to swing higher.' : 'Lean back.');
    a.secret('swing');
    this.why.goal = [o.x + 2.9, o.z - 1.2];
  }
  seatEye() {
    const o = this.items.swing,
      L = 4.9 - 1.42,
      s = Math.sin(this.sa || 0),
      c = Math.cos(this.sa || 0);
    return V(o.x, o.y + 4.9 - L * c, o.z - L * s);
  }
  // where your body is while you sit or play (suit.js)
  body() {
    const P = this.a.P;
    if (this.rover.on) return this.rover.body();
    if (this.golf.on) return this.golf.body();
    if (!this.swinging || P.mode !== 'seat') return;
    // on the swing the legs reach out on the way forward, and fold on the way back
    const o = this.items.swing,
      a = this.sa || 0,
      k = cl(0.5 + (this.sv || 0) * 0.9, 0, 1);
    this.leg = (this.leg ?? 0.5) + (k - (this.leg ?? 0.5)) * 0.08;
    const z = -0.34 - this.leg * 0.32,
      y = 0.24 + this.leg * 0.12;
    return {
      M: new THREE.Matrix4()
        .copy(o.W)
        .multiply(new THREE.Matrix4().makeTranslation(0, 4.9, 0))
        .multiply(new THREE.Matrix4().makeRotationX(a))
        .multiply(new THREE.Matrix4().makeTranslation(0, -4.9, 0)),
      eye: [0, 1.42, 0],
      feet: [
        [-0.13, y, z],
        [0.13, y, z - 0.03],
      ],
      hands: [V(-0.3, 1.22, -0.02), V(0.3, 1.22, -0.02)],
      yaw: wrap(P.yaw),
      up: P.pitch - a,
      lean: -0.05 - this.leg * 0.14,
      toe: 0.25 * this.leg,
    };
  }
  // ---- modes
  bar(m, snd) {
    return m === 'star' || m === 'scope'
      ? this.stars.bar(m, snd)
      : m === 'drive'
        ? [['quit', 'Get out', 'main'], ['photo', 'Postcard'], snd]
        : m === 'golf'
          ? [['quit', 'Put the club away', 'main'], snd]
          : m === 'helm'
            ? this.helm.bar(snd)
            : m === 'swing'
              ? [['quit', 'Jump off', 'main'], ['photo', 'Postcard'], snd]
              : m === 'look'
                ? [['quit', 'Step back', 'main']]
                : [];
  }
  more() {
    const P = this.a.P;
    return P.area === 'out' &&
      this.inField(P.pos.x, P.pos.z, 3) &&
      !(this.flagAt && Math.hypot(P.pos.x - this.flagAt[0], P.pos.z - this.flagAt[2]) < 10)
      ? [['plant', 'Plant your flag', 'main']]
      : [];
  }
  hint(m) {
    const t = this.a.ui.touch;
    return m === 'drive'
      ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> drive &nbsp; <kbd>shift</kbd> faster &nbsp; <kbd>space</kbd> hop'
      : m === 'golf'
        ? 'Hold <kbd>space</kbd> or the mouse, let go at the right moment'
        : m === 'helm'
          ? 'Pull the wheel round, or <kbd>A</kbd><kbd>D</kbd> &nbsp; <kbd>space</kbd> pops a house'
          : m === 'star'
            ? this.stars.draw
              ? 'Click a star, then the next one'
              : 'Drag to look around, scroll to look closer'
            : m === 'swing'
              ? 'Hold <kbd>space</kbd> to swing higher'
              : m === 'scope'
                ? 'Scroll to look closer, or click on Taiwan'
                : '';
  }
  back() {
    const m = this.a.m,
      a = this.a,
      P = a.P;
    if (a.cine.busy) return;
    if (m !== 'walk') a.ui.say('');
    if (m === 'drive') this.undrive();
    else if (m === 'star' && this.stars.draw) {
      this.stars.draw = null;
      this.stars.redraw();
      a.mode('star');
    } else if (m === 'star' || m === 'scope') this.stars.leave();
    else if (m === 'helm') this.helm.leave();
    else if (m === 'golf' || m === 'look') {
      this.golf.quit();
      a.cine
        .play(async () => {
          P.mode = 'cine';
          const [x, z] = m === 'golf' ? this.golf.stand : [P.eye.x + Math.sin(0.9) * 0.7, P.eye.z + Math.cos(0.9) * 0.7],
            e = P.eye.clone(),
            far = m === 'golf' && Math.hypot(e.x - x, e.z - z) > 4,
            to = [x + (m === 'golf' ? 0.9 : 0), 0, z + (m === 'golf' ? 0.9 : 0)];
          to[1] = P.floor(to[0], to[2], 9) + 1.55;
          const go = () => {
            P.stand(to[0], to[2], 'out');
            P.pitch = P.pitchT = -0.05;
            P.fov = P.fovT = a.fit(56);
          };
          if (far) await a.blink(go);
          else {
            await P.fly(to, null, 0.8, { dir: [P.yaw, -0.05], fov: a.fit(56) });
            go();
          }
        })
        .then(() => a.mode('walk'));
    } else if (m === 'swing') this.unsway();
  }
  unsway() {
    const a = this.a,
      P = a.P,
      o = this.items.swing,
      v = (this.sv || 0) * 3.5;
    this.swinging = false;
    this.why.goal = null;
    const e = P.eye.clone();
    P.area = 'out';
    P.mode = 'walk';
    P.range = null;
    P.roll = 0;
    P.pos.set(e.x, Math.max(e.y - 1.55, this.h(e.x, e.z)), e.z);
    P.vel.set(0, Math.max(0, v * Math.sin(this.sa)) + 0.3, -v * Math.cos(this.sa));
    P.air = true;
    P.big = true;
    P.hold = 0;
    P.from = P.pos.y;
    P.peak = 0;
    P.fovT = a.fit(56);
    a.mode('walk');
  }
  quit() {
    const a = this.a,
      P = a.P;
    if (this.rover.on) {
      this.rover.on = false;
      a.snd.motor(null);
      this.why.ride = false;
    }
    this.golf.quit();
    this.stars.quit();
    this.helm.quit();
    this.swinging = false;
    this.why.goal = null;
    P.roll = 0;
    a.ui.meter();
    a.ui.power();
  }
  act(k, v, b) {
    const s = this.stars,
      m = this.a.m,
      f =
        {
          quit: () => this.back(),
          birth: () => m === 'star' && s.birth(),
          drawstar: () => m === 'star' && s.start(),
          finish: () => s.draw && s.finish(),
          undo: () => s.draw && s.undo(),
          names: () => {
            s.names = !s.names;
            this.a.bar();
          },
          over: () => m === 'scope' && s.over(),
          plant: () => this.plant(),
          fall: () => this.fall(v === 'air'),
          copymsg: () => this.a.copy(this.msg || MAIL, b),
        }[k] || this.helm.act(k, v);
    f?.();
  }
  tap(x, y) {
    const m = this.a.m;
    if (m === 'star' || m === 'scope') return this.stars.tap(x, y);
    if (m === 'helm') {
      this.helm.tap(x, y);
      return true;
    }
    return m === 'golf' || m === 'drive' || m === 'swing' || m === 'look';
  }
  down(e) {
    if (this.a.m === 'helm') this.helm.down(...this.a.xy(e));
    if (this.a.m === 'golf') this.golf.press(true);
    if (this.a.m === 'swing') this.pump = true;
  }
  up() {
    this.helm.up();
    if (this.a.m === 'golf') this.golf.press(false);
    this.pump = false;
  }
  space(d) {
    const m = this.a.m;
    if (m === 'golf') {
      this.golf.press(d);
      return true;
    }
    if (m === 'helm') {
      if (d) this.helm.any();
      return true;
    }
    if (m === 'swing') {
      this.pump = d;
      return true;
    }
    if (m === 'drive') {
      const r = this.rover;
      if (d && !r.fly) {
        r.fly = true;
        r.air = 0;
        r.len = 0;
        r.vy = Math.max(r.vy, 0) + 1.75;
      }
      return true;
    }
    return m === 'star' || m === 'scope' || m === 'look';
  }
  key(e) {
    if (this.helm.key(e)) return true;
    if (e.code === 'KeyF' && this.a.m === 'walk' && this.more().length) {
      this.plant();
      return true;
    }
    if (e.code === 'KeyU' && this.stars.draw) {
      this.stars.undo();
      return true;
    }
    return this.a.m === 'star' && this.stars.draw && /Key/.test(e.code) && e.code !== 'KeyP';
  }
  words() {
    const a = this.a;
    return (this.wl ??= {
      duck: () => this.rain(),
      cheese: () => this.cheese(),
      snow: () => this.snow(),
      party: () => this.party(),
      chaos: () => this.helm.chaos(),
      borg: () => this.helm.borg(),
      taiwan: () => {
        const at = a.taiwan();
        a.P.face(at);
        a.ui.say(`${taipei()} over there. 384,400 km.`, 5);
      },
      hello: () => {
        this.why.say('Hello, hello!', 5);
        this.why.do('wave', 2);
        a.inside.how.do('wave', 2);
      },
      why: () => {
        this.why.say('Yes?', 4);
        this.why.do('hop', 1);
      },
      how: () => {
        a.inside.how.do('dance', 2.4);
        a.snd.fx('hello', { low: 1 });
      },
      sudo: () => a.ui.say('No boss up here. But you only weigh one sixth.', 5),
      help: () => a.help(),
    });
  }
  typed(w) {
    for (const [k, f] of Object.entries(this.words()))
      if (w.endsWith(k) && (k.length > 3 || this.a.m === 'walk')) {
        f();
        return true;
      }
    return false;
  }
  // how many letters of one of the words are already there
  begins(w) {
    const l = Object.keys(this.words());
    for (let n = Math.min(5, w.length); n; n--) if (l.some(k => k.length > n && k.startsWith(w.slice(-n)))) return n;
    return 0;
  }
  // ---- jokes
  rain() {
    const sc = this.sc,
      a = this.a;
    a.secret('rain');
    a.snd.fx('quack');
    a.ui.say('A bit early for rain.', 4);
    if (!this.ducks) {
      const C = (g, c) => {
          const n = g.attributes.position.count,
            q = new Float32Array(n * 3),
            k = new THREE.Color(c);
          for (let i = 0; i < n; i++) q.set([k.r, k.g, k.b], i * 3);
          g.setAttribute('color', new THREE.BufferAttribute(q, 3));
          g.deleteAttribute('uv');
          return g;
        },
        E = (x, y, z, r, s, c, w = 14, h = 10) => {
          const g = new THREE.SphereGeometry(1, w, h);
          g.scale(...r);
          g.translate(x, y, z);
          return C(g, c);
        };
      const geo = mergeGeometries([
        E(0, 0.4, 0, [0.52, 0.4, 0.68], 1, '#ffc81e', 18, 12),
        E(0, 0.56, -0.52, [0.22, 0.2, 0.3], 1, '#ffc81e', 10, 8),
        E(0, 0.96, 0.3, [0.35, 0.34, 0.35], 1, '#ffc81e', 16, 12),
        E(0, 0.9, 0.66, [0.17, 0.06, 0.18], 1, '#f0742c', 10, 6),
        E(0.2, 1.06, 0.55, [0.05, 0.055, 0.05], 1, '#101216', 8, 6),
        E(-0.2, 1.06, 0.55, [0.05, 0.055, 0.05], 1, '#101216', 8, 6),
      ]);
      const n = 60,
        m = new THREE.InstancedMesh(
          geo,
          new THREE.ShaderMaterial({
            uniforms: sc.S,
            vertexShader:
              'attribute vec3 color; varying vec3 vP,vN,vC; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(instanceMatrix)*normal; vC=color; gl_Position=projectionMatrix*viewMatrix*w; }',
            fragmentShader: `${NOISE} ${LIGHT} varying vec3 vP,vN,vC; void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); float s=max(dot(N,sunD),0.); if(s>0.) s*=things(vP,N); vec3 L=sunC*.62*s+(fillC*(.6+.4*N.y)*1.9+earC*max(dot(N,earD),0.)*.85)+lampsAt(vP,N,.2)*warm*.6; vec3 H=normalize(sunD+E); gl_FragColor=vec4(vC*L+sunC*s*pow(max(dot(N,H),0.),60.)*.6+vec3(.02)*pow(1.-max(dot(N,E),0.),4.),1.); }`,
          }),
          n,
        );
      m.frustumCulled = false;
      m.layers.enable(CAST);
      sc.scene.add(m);
      this.ducks = { m, n, l: [] };
    }
    const e = a.P.eye,
      D = this.ducks;
    D.m.visible = true;
    D.t = 0;
    D.l = Array.from({ length: D.n }, (_, i) => {
      const q = R() * 6.28,
        d = 14 * Math.sqrt(R());
      let x = e.x + Math.cos(q) * d - Math.sin(a.P.yaw) * 11,
        z = e.z + Math.sin(q) * d - Math.cos(a.P.yaw) * 11;
      const far = Math.hypot(x - e.x, z - e.z);
      if (far < 4.4) {
        x = e.x + ((x - e.x) / far) * 4.4;
        z = e.z + ((z - e.z) / far) * 4.4;
      }
      return {
        x,
        z,
        y: e.y + 9 + R() * 16,
        vy: 0,
        vx: (R() - 0.5) * 0.4,
        vz: (R() - 0.5) * 0.4,
        r: [R() * 6, R() * 6, R() * 6],
        w: [(R() - 0.5) * 3, (R() - 0.5) * 3, (R() - 0.5) * 3],
        s: 0.22 + R() * 0.26,
        b: 0,
      };
    });
  }
  rainStep(dt, g) {
    const D = this.ducks;
    if (!D?.m.visible) return;
    D.t += dt;
    const M = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      E = new THREE.Euler();
    D.l.forEach((d, i) => {
      if (!d.rest) {
        d.vy -= g * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        for (let k = 0; k < 3; k++) d.r[k] += d.w[k] * dt;
        const h = this.h(d.x, d.z),
          inH = Math.abs(d.x) < 3.3 && d.z > -1.4 && d.z < 5 ? 3.45 : h;
        if (d.y < inH) {
          d.y = inH;
          d.b++;
          if (i % 4 === 0) this.a.snd.fx('quack');
          if (inH === h) this.dust.puff(d.x, d.z, { n: 6, v: 0.8, up: 0.7 });
          d.vy = Math.abs(d.vy) * 0.52;
          d.w = d.w.map(v => v * 0.6);
          d.vx += (R() - 0.5) * 0.5;
          d.vz += (R() - 0.5) * 0.5;
          if (d.vy < 0.45) {
            d.rest = 1;
            d.r[0] = 0;
            d.r[2] = 0;
          }
        }
      }
      const f = D.t > 34 ? Math.max(0, 1 - (D.t - 34) / 2) : 1;
      M.compose(V(d.x, d.y, d.z), q.setFromEuler(E.set(...d.r)), V(d.s * f, d.s * f, d.s * f));
      D.m.setMatrixAt(i, M);
    });
    D.m.instanceMatrix.needsUpdate = true;
    if (D.t > 36) D.m.visible = false;
  }
  cheese() {
    const S = this.sc.S,
      to = S.cheese.value > 0.5 ? 0 : 1,
      f = S.cheese.value;
    this.a.ui.say(to ? 'So it was true.' : 'Back to stone.', 4);
    this.a.cine.tween(
      2.4,
      k => {
        S.cheese.value = f + (to - f) * k;
      },
      undefined,
      'cheese',
    );
  }
  snow() {
    this.snowT = 22;
    this.a.ui.say('It has never snowed here before.', 5);
  }
  party() {
    const a = this.a,
      sc = this.sc;
    if (this.partyT > 0) {
      this.partyT = 14;
      return;
    }
    this.partyT = 14;
    this.pb = 0.4;
    a.ui.say('Party on the near side of the Moon.', 5);
    if (a.m === 'walk' && sc.night < 0.6) {
      this.dusk = a.sunWant;
      a.sunTo(Math.sign(this.dusk || -1) * 0.08, 1.6);
    }
    this.why.do('dance', 6);
    this.a.inside.how.do('dance', 6);
    if (this.a.snd.on && this.a.snd.track < 0) this.a.inside.record(1);
  }
  burst() {
    const P = this.a.P,
      sc = this.sc,
      n = (this.bn = (this.bn || 0) + 1),
      in0 = P.area !== 'out',
      e = in0 ? V(0, 1.6, -3) : P.eye,
      w = in0 ? 0 : P.yaw,
      y = w + (R() - 0.5) * 1.0,
      d = 44 + R() * 26,
      x = e.x - Math.sin(y) * d,
      z = e.z - Math.cos(y) * d,
      c = [
        [1, 0.52, 0.16],
        [0.2, 0.55, 1],
        [1, 0.24, 0.42],
        [0.25, 0.95, 0.5],
        [1, 0.8, 0.34],
        [0.62, 0.4, 1],
      ][n % 6],
      g = this.h(x, z),
      h = Math.max(5, e.y - g + d * (0.1 + R() * 0.16)),
      kind = ['ask', 'ball', 'planet', 'ball', 'ring'][(n - 1) % 5],
      at = this.sparks.shell(x, g, z, h, kind, c, w, P.g);
    this.dust.puff(x, z, { n: 26, v: 2.2, up: 1.6, r: 0.4, size: 0.04 });
    this.flashes.push({ t: at, c });
  }
  photo() {
    const a = this.a;
    a.snd.fx('shot');
    a.draw();
    const u = postcard(a.cv, NAME);
    a.ui.open(
      'A postcard for you',
      `<img class="shotimg" src="${u}" alt="A postcard with the view you had just now"><p>Right-click it, or press long on a phone, to keep it. It was made in your browser and nobody else has it.</p><button class="act" type="button" data-do="photo">Take another one</button>`,
      { id: 'photo', close: a.ui.isOpen ? a.ui.onClose : null },
    );
  }
  map() {
    const P = this.a.P,
      o = P.area === 'out';
    return drawMap(this.sc, { lamps: LAMPS.map(l => l.name), rover: this.rover, you: { x: P.eye.x, z: P.eye.z, yaw: P.yaw } });
  }
  mark(g) {
    if (this.a.P.area !== 'out') return;
    this.click.p.set(g.x, g.y + 0.06, g.z);
    this.click.on = 1;
  }
  // ---- coming and going
  hello() {
    this.why.do('wave', 2.6);
    this.a.snd.fx('hello');
  }
  arrived() {
    const w = this.why;
    w.knockT = 0;
    if (!w.follow) {
      w.follow = true;
      w.say(store.get('met', 0) ? 'There you are!' : "Hi, I'm Why. I ask the questions.", 6);
      store.set('met', 1);
    }
  }
  knock() {
    this.why.knock();
  }
  async place(k) {
    const a = this.a,
      P = a.P,
      h = this.h,
      sc = this.sc,
      X = PLACE,
      f = (x, z, at) => [x, z, at],
      s9 = Math.sin(DUCKY),
      c9 = Math.cos(DUCKY),
      u = this.un,
      r = this.rover,
      m = /^lamp(\d+)$/.exec(k);
    let q;
    if (m) {
      const l = sc.lampAt[+m[1] - 1];
      q = f(l.board.x + Math.sin(l.ry) * 2.2, l.board.z + Math.cos(l.ry) * 2.2, [l.head.x, l.y + 1.35, l.head.z]);
    } else
      q =
        {
          porch: f(6.62, 2.87, [2.6, 2.1, -14]),
          chair: f(2.1, -5.7, [3.3, 0.5, -7.6]),
          scope: f(5.2, -6.6, [5.5, 1.2, -8.6]),
          rover: (() => {
            const e = r.at(-2.3, 0, 0.8),
              l = r.at(0, 1, 0);
            return f(e.x, e.z, l.toArray());
          })(),
          golf: f(X.golf[0] + 2.4, X.golf[1] + 2.6, [X.golf[0], 0, X.golf[1]]),
          helm: f(X.helm[0] + 0.25, X.helm[1] + 3.3, [X.helm[0], 1.0, X.helm[1] - 4]),
          stand: f(X.drop[0] - 1.0, X.drop[1] + 3.6, [X.drop[0], 1.3, X.drop[1]]),
          dish: f(X.dish[0] + 0.6, X.dish[1] + 4.2, [X.dish[0], 1.6, X.dish[1]]),
          rocket: f(X.rocket[0] - 3.0, X.rocket[1] + 5.0, [X.rocket[0], 1.5, X.rocket[1]]),
          duck: f(X.duck[0] + s9 * 4.4, X.duck[1] + c9 * 4.4, [X.duck[0], 1.0, X.duck[1]]),
          edge: f(u.x + 1.5, edge(sc.lamps) + 2.6, [u.x - 4, 0.6, u.z + 20]),
          solar: f(X.solar[0] - 4.5, X.solar[1] + 5.5, [X.solar[0], 1.8, X.solar[1]]),
        }[k] || f(6.62, 2.87, [2.6, 2.1, -14]);
    await a.cine.play(() =>
      a.blink(() => {
        a.mode('cine');
        P.area = 'out';
        a.noAir();
        store.set('went', 1);
        P.stand(q[0], q[1], 'out');
        P.face(q[2], true);
        P.fov = P.fovT = a.fit(56);
        const w = this.why;
        w.follow = true;
        w.knockT = 0;
        const sd = k === 'dish' || k === 'golf' ? -1.9 : 1.9;
        w.side = Math.sign(sd);
        w.x = q[0] - Math.sin(P.yaw) * 3.1 + Math.cos(P.yaw) * sd;
        w.z = q[1] - Math.cos(P.yaw) * 3.1 - Math.sin(P.yaw) * sd;
        const t = V(w.x, h(w.x, w.z), w.z);
        P.push(t);
        w.x = t.x;
        w.z = t.z;
        w.y = w.g(w.x, w.z);
        w.air = false;
        a.pets?.put();
      }),
    );
    a.mode('walk');
    if (k === 'chair') this.stars.enter();
    if (k === 'scope') this.stars.look();
    if (k === 'rover') this.drive();
    if (k === 'golf') this.golf.enter();
    if (k === 'helm') await this.helm.enter();
    if (m && this.openLamp) {
      this.openLamp = 0;
      this.lamp(+m[1] - 1);
    }
  }
  event(k, v) {
    const P = this.a.P;
    if (P.area !== 'out') return;
    const soft = (x, z, y) => y - this.h(x, z) < 0.07;
    if (k === 'step' && soft(v.x, v.z, v.y)) {
      this.sc.prints.add(v.x, v.z, v.a, v.foot ? 1 : 2);
      this.dust.puff(v.x, v.z, { n: 6, v: 0.55 + v.hit * 0.4, up: 0.5 + v.hit * 0.25, dir: v.a, wide: 1.1, size: 0.01, r: 0.06 });
    }
    if (k === 'jump' && soft(P.pos.x, P.pos.z, P.pos.y)) this.dust.puff(P.pos.x, P.pos.z, { n: 16, v: 0.9, up: 0.7 });
    if (k === 'land') {
      if (soft(P.pos.x, P.pos.z, P.pos.y)) {
        for (const s of [-1, 1])
          this.sc.prints.add(P.pos.x + Math.cos(P.yaw) * 0.13 * s, P.pos.z - Math.sin(P.yaw) * 0.13 * s, P.yaw + 0.07 * s, 1);
        this.dust.puff(P.pos.x, P.pos.z, { n: Math.min(70, 12 + v.hit * 13), v: 0.8 + v.hit * 0.42, up: 0.5 + v.hit * 0.28 });
      } else if (P.pos.y > 2.9 && Math.abs(P.pos.x) < 3.4 && P.pos.z > -1.5 && P.pos.z < 5.2 && !this.roofed) {
        this.roofed = 1;
        this.a.secret('roof');
        this.a.snd.fx('win');
        this.a.ui.say('You found the best seat of the house.', 5);
      }
    }
    if (k === 'far' && !this.farT) {
      this.farT = 6;
      this.a.ui.say('Your air is not enough to walk further. Take the rover.', 5);
    }
  }
  step(dt, t) {
    const a = this.a,
      P = a.P,
      sc = this.sc,
      out = P.area === 'out',
      g = P.g,
      S = sc.S;
    P.started = 1;
    this.farT = Math.max(0, (this.farT || 0) - dt);
    S.blink.value = Math.sin(t * 2.4) > 0.8 ? 1 : 0.06;
    if (this.click.on > 0) this.click.on -= dt * 1.5;
    this.rover.step(dt);
    if (this.golf.on) this.golf.step(dt);
    this.drop.step(dt);
    this.helm.step(dt, t);
    this.why.step(dt, t);
    this.stars.step(dt);
    this.rainStep(dt, g);
    this.dust.step(dt, g);
    if (this.stars.scope) this.dust.mesh.visible = false;
    this.glows.step();
    // the panels follow the sun, the duck wobbles
    const d = S.sunD.value,
      ya = Math.atan2(d.x, d.z),
      w = ya - (this.sy ?? ya),
      nn = w - 2 * PI * Math.round(w / (2 * PI));
    this.sy = (this.sy ?? ya) + nn * Math.min(1, dt * 1.5);
    const sk = Math.round(this.sy * 500);
    if (sk !== this.sk) {
      this.sk = sk;
      this.Y.turn('solar', [0, this.sy + PI / 2, 0], [0, sc.dy.solar || 0, 0]);
      sc.shadowDirty = true;
    }
    if (this.squash > 0.002) {
      this.squash *= Math.exp(-dt * 3);
      this.dq = (this.dq || 0) + dt;
      const q = this.squash * Math.sin(this.dq * 17) * 0.1;
      this.Y.turn('duck', [0, 0, q * 0.8], [0, sc.dy.duck || 0, 0], 1 + q * 0.3);
    }
    // the ground that is made by walking on it
    const e = P.eye;
    if (out && this.inField(e.x, e.z, -6)) {
      const R2 = this.rover,
        on = R2.on,
        vx = on ? -Math.sin(R2.yaw) * R2.v : P.vel.x,
        vz = on ? -Math.cos(R2.yaw) * R2.v : P.vel.z;
      this.paint(e.x + vx * 0.75, e.z + vz * 0.75, on ? 6.4 : 5.0);
      if (this.why.follow && !this.why.ride) this.paint(this.why.x, this.why.z, 1.7);
    }
    this.build(dt);
    const inF = out && this.inField(e.x, e.z, 1) && (a.m === 'walk' || a.m === 'drive');
    if (inF) {
      a.ui.meter(`${this.cells.toLocaleString('en')} m²`, 'drawn by you');
      this.wasF = 1;
      if (this.cells > 60) a.done('map', 'Somebody has to be first');
      if (!this.whyF) {
        this.whyF = 1;
        this.why.say('Nobody has drawn this yet. Keep walking!', 7);
      }
    } else if (this.wasF) {
      this.wasF = 0;
      if (a.m !== 'golf') a.ui.meter();
    }
    const mk = this.more().length;
    if (mk !== this.mk && a.m === 'walk') {
      this.mk = mk;
      a.bar();
    }
    for (const o of Object.values(this.items)) {
      if (o.k === 0 && out && Math.hypot(e.x - o.x, e.z - o.z) < o.r) {
        o.k = 1e-4;
        for (const p of o.parts) this.f.parts[p].visible = true;
        this.paint(o.x, o.z, o.r * 0.75);
        a.snd.fx('win');
        sc.shadowDirty = true;
      }
      if (o.k > 0 && o.k < 1) {
        o.k = Math.min(1, o.k + dt / 3.2);
        const c = o.k >= 1 ? 1e6 : o.y - 0.3 + o.k * (o.h + 0.4);
        this.wu.cuts.value[o.id] = c;
        for (const p of o.parts) this.f.cuts[p].value = c;
        if (o.k >= 1) {
          this.extra.push({
            p: V(o.x, o.y + (o.n === 'swing' ? 4.5 : o.n === 'door' ? 1.2 : 2.6), o.z + (o.n === 'door' ? 0.6 : 0)),
            c: V(1, 0.74, 0.42),
            k: o.n === 'swing' ? 1.5 : o.n === 'door' ? 0.5 : 1.1,
          });
        }
      }
    }
    sc.extra = this.extra;
    this.wires.visible = out && e.z < edge(sc.lamps) + 40;
    {
      const o = this.items.swing,
        L = 3.48;
      if (this.swinging) {
        this.sv += -(g / 3.9) * Math.sin(this.sa) * dt;
        if (this.pump && (this.sv * this.sv) / 2 + (g / 3.9) * (1 - Math.cos(this.sa)) < (g / 3.9) * 0.46)
          this.sv += Math.sign(this.sv || 1) * dt * 0.085 * Math.sqrt(g / 1.62);
        this.sv *= 1 - dt * 0.012;
        this.sa += this.sv * dt;
      } else if (Math.abs(this.sa || 0) > 0.001) {
        this.sv += (-(g / 3.9) * Math.sin(this.sa) - this.sv * 0.35) * dt;
        this.sa += this.sv * dt;
      }
      if (this.sa !== undefined && this.sa !== this.sa0) {
        this.sa0 = this.sa;
        this.f.parts.seat.matrix
          .copy(o.M)
          .multiply(new THREE.Matrix4().makeTranslation(0, 4.9, 0))
          .multiply(new THREE.Matrix4().makeRotationX(this.sa))
          .multiply(new THREE.Matrix4().makeTranslation(0, -4.9, 0));
        this.f.parts.seat.matrixWorldNeedsUpdate = true;
      }
      if (this.swinging && P.mode === 'seat') {
        P.eye.copy(this.seatEye());
        if (!P.calm) {
          const dp = this.sa * 0.55 - (this.lp || 0);
          this.lp = this.sa * 0.55;
          P.pitchT = cl(P.pitchT + dp, -1.4, 1.5);
          P.pitch = cl(P.pitch + dp, -1.4, 1.5);
        }
      } else this.lp = this.sa * 0.55;
      const lf = o.k >= 1 ? 1 : 0;
      if (this.items.door.k >= 1 && this.lk !== undefined) {
        this.lk += (1 - this.lk) * Math.min(1, dt * 1.1);
      } else if (this.items.door.k >= 1) this.lk = 0;
      if (this.lk !== undefined && this.lk < 0.999) {
        const D = this.items.door,
          p = this.f.w.pivot.leaf,
          T = new THREE.Matrix4();
        this.f.parts.leaf.matrix
          .copy(D.M)
          .multiply(T.clone().makeTranslation(...p))
          .multiply(T.clone().makeRotationY(-1.25 * this.lk))
          .multiply(T.clone().makeTranslation(-p[0], -p[1], -p[2]));
        this.f.parts.leaf.matrixWorldNeedsUpdate = true;
      }
    }
    // Why asks about each lamp you come to
    if (out && a.m === 'walk')
      sc.lampAt.forEach((l, i) => {
        if (!this.asked[i] && Math.hypot(e.x - l.x, e.z - l.z) < 4.3) {
          this.asked[i] = 1;
          this.why.say(LAMPS[i].q, 9);
          this.why.open = false;
        }
      });
    if (this.snowT > 0) {
      this.snowT -= dt;
      for (let i = 0; i < Math.ceil(dt * 250); i++) {
        const q = R() * 6.283,
          d = 1.2 + 13 * Math.sqrt(R()),
          x = e.x + Math.cos(q) * d - Math.sin(P.yaw) * 5,
          z = e.z + Math.sin(q) * d - Math.cos(P.yaw) * 5;
        this.dust.add(
          x,
          e.y + 3.6 + R() * 2.6,
          z,
          (R() - 0.5) * 0.34,
          -0.62 - R() * 0.45,
          (R() - 0.5) * 0.34,
          0.03 + R() * 0.035,
          9,
          [0.86, 0.93, 1.05],
          this.h(x, z) + 0.02,
          0,
        );
      }
    }
    if (this.partyT > 0) {
      this.partyT -= dt;
      if ((this.pb = (this.pb || 0) - dt) < 0 && this.partyT > 1.5) {
        this.pb = 0.85;
        this.burst();
      }
      sc.lampAt.forEach((l, i) => {
        const q = t * 1.3 + i * 0.8;
        l.c = [0, 2.1, 4.2].map(o => 0.16 + 0.84 * Math.max(0, Math.cos(q + o)) ** 1.5);
      });
      if (this.partyT <= 0) {
        sc.lampAt.forEach(l => {
          l.c = null;
        });
        if (this.dusk !== undefined) {
          const t1 = this.dusk;
          this.dusk = undefined;
          if (Math.abs(sc.t) < 0.2 && a.m !== 'star') a.sunTo(t1, 3);
        }
      }
    }
    {
      const F = this.flashes,
        now = S.time.value;
      if (F.length) {
        const f = (sc.flash ||= V());
        f.set(0, 0, 0);
        for (const q of F) {
          const k = now - q.t;
          if (k > 0 && !P.calm) f.add(V(...q.c).multiplyScalar(0.1 * Math.min(1, k * 9) * Math.exp(-k * 1.9)));
        }
        this.flashes = F.filter(q => now - q.t < 3);
        if (!this.flashes.length) f.set(0, 0, 0);
      }
      this.sparks.step();
    }
    const wy = this.why,
      b = this.rover;
    sc.moving = [
      [wy.x, wy.z, 0.24, 0.6 * cl(1 - (wy.y - this.h(wy.x, wy.z)) * 1.5, 0, 1)],
      [b.x, b.z, 1.15, 0.6 * cl(1 - (b.y - this.h(b.x, b.z)), 0, 1)],
    ];
  }
}
// what the waiting things look like before they are real
const arc = (r, y, a0, a1, n, f) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return f(Math.cos(a) * r, Math.sin(a) * r, y);
  });
const SKETCH = {
  swing: () => [
    ...[-1, 1].flatMap(s => [
      [
        [s * 1.72, 5, -0.05],
        [s * 2.02, -0.2, -1.5],
      ],
      [
        [s * 1.72, 5, 0.05],
        [s * 2.02, -0.2, 1.5],
      ],
      [
        [s * 1.87, 2.1, -0.86],
        [s * 1.87, 2.1, 0.86],
      ],
      [
        [s * 0.3, 4.9, 0],
        [s * 0.3, 0.68, 0],
      ],
    ]),
    [
      [-2, 5.03, 0],
      [2, 5.03, 0],
    ],
    [
      [-0.37, 0.68, -0.13],
      [0.37, 0.68, -0.13],
      [0.37, 0.68, 0.13],
      [-0.37, 0.68, 0.13],
      [-0.37, 0.68, -0.13],
    ],
  ],
  door: () => [
    [
      [-0.67, -0.2, 0],
      [-0.67, 2.3, 0],
      [0.67, 2.3, 0],
      [0.67, -0.2, 0],
    ],
    [
      [-0.53, 0, 0],
      [-0.53, 2.16, 0],
      [0.53, 2.16, 0],
      [0.53, 0, 0],
      [-0.53, 0, 0],
    ],
    [
      [-0.31, 2.34, 0],
      [0.31, 2.34, 0],
      [0.31, 2.58, 0],
      [-0.31, 2.58, 0],
      [-0.31, 2.34, 0],
    ],
    arc(0.05, 0, 0, 2 * PI, 10, (x, y) => [0.4 + x, 1.05 + y, 0]),
  ],
  dome: () => [
    arc(1.52, 0.3, 0, 2 * PI, 40, (x, z, y) => [x, y, z]),
    arc(1.58, -0.15, 0, 2 * PI, 40, (x, z, y) => [x, y, z]),
    ...[0, PI / 3, (2 * PI) / 3].map(q =>
      arc(1, 0, 0, PI, 26, (x, y) => [Math.cos(q) * x * 1.46, 0.34 + y * 2.37, Math.sin(q) * x * 1.46]),
    ),
    [
      [0, 0.3, 0],
      [0.05, 0.7, 0],
      [-0.03, 1.1, 0],
      [0.05, 1.5, 0],
    ],
    arc(0.42, 0, 0, 2 * PI, 18, (x, y) => [x, 1.86 + y, 0]),
    arc(0.33, 0, 0, 2 * PI, 16, (x, y) => [0.4 + x, 1.56 + y, 0]),
    arc(0.33, 0, 0, 2 * PI, 16, (x, y) => [-0.38 + x, 1.6 + y, 0]),
  ],
};
