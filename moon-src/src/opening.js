// The arrival: in the dark along the lamps, while the sun comes up, through the round window, and into the room.
import * as THREE from 'three';
import { INTRO } from './data.js';
import { H } from './plan.js';
import { edge } from './ground.js';
import { ease } from './cine.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI;
export async function opening(a) {
  const sc = a.sc,
    P = a.P,
    c = a.cine,
    ui = a.ui,
    h = (x, z) => sc.ter.height(x, z),
    L = sc.lampAt,
    n = Math.min(10, L.length),
    S0 = -0.17,
    S1 = -0.72;
  a.intro = true;
  a.pets?.wait();
  a.mode('cine');
  P.mode = 'cine';
  P.area = 'out';
  ui.cls('cap', true);
  sc.day(S0);
  a.exp = 1.7;
  a.expWant = undefined;
  // beside the posts, never through them
  const pts = [V(L[n - 1].x - 2.2, h(L[n - 1].x - 2.2, edge(n) - 7) + 2.6, edge(n) - 7)];
  for (let i = n - 1; i >= 0; i--) {
    const l = L[i],
      s = i % 2 ? -1.5 : 1.35,
      y = Math.max(h(l.x + s, l.z), l.y);
    pts.push(V(l.x + s, y + 1.75 + i * 0.06, l.z));
  }
  pts.push(V(0.1, 1.62, -4.6), V(0, 1.58, -2.1), V(0, 1.55, 0.2), V(0, 1.55, 2.25));
  const k = new THREE.CatmullRomCurve3(pts, false, 'centripetal'),
    T = 9.6,
    p = V(),
    q = V();
  k.arcLengthDivisions = 400;
  const len = k.getLength(),
    inside = 1 - (2.25 + 1.15) / len;
  let last = [PI, 0, -9],
    turn = 0;
  const wrap = q => q - 2 * PI * Math.round(q / (2 * PI));
  const put = u => {
    k.getPointAt(Math.min(1, u), p);
    P.eye.copy(p);
    k.getPointAt(Math.min(1, u + 9 / len), q);
    const w = ease.soft(Math.min(1, u * 1.15)),
      aim = V(0, 2.0 - 0.4 * ease.soft(Math.min(1, Math.max(0, (u - 0.72) / 0.16))), -0.6);
    q.lerp(aim, 0.35 + 0.65 * w);
    if (p.z < aim.z - 1.2) {
      const [y, x] = P.angles(q.toArray());
      P.yaw = P.yawT = y;
      P.pitch = P.pitchT = x;
      last = [y, x, p.z];
    } else if (!turn) {
      const m = 1 - ease.soft(Math.min(1, (p.z - last[2]) / 2.4));
      P.yaw = P.yawT = PI + wrap(last[0] - PI) * m;
      P.pitch = P.pitchT = last[1] * m;
    }
  };
  put(0);
  P.fov = P.fovT = a.fit(50);
  P.look();
  const say = (t, s, w) =>
    c.wait(w).then(() => {
      if (!c.fast) ui.say(t, s);
    });
  a.started = true;
  a.snd.space('out', 0);
  await c.play(async () => {
    say(INTRO[0], 2.9, 0.7);
    say(INTRO[1], 3.0, 4.0);
    let was = 0;
    // while the last metres pass, turn around once: there is the window, and the Earth in it
    const around = c.wait(T - 0.9).then(() => {
      turn = 1;
      return c.tween(
        2.9,
        u => {
          P.yaw = P.yawT = PI * (1 - u);
          P.pitch = P.pitchT = -0.05 * Math.sin(u * PI) - 0.015 * u;
          P.fov = P.fovT = a.fit(50) + (a.fit(56) - a.fit(50)) * u;
        },
        ease.soft,
      );
    });
    await c.tween(
      T,
      (u, t) => {
        put(u);
        sc.day(S0 + (S1 - S0) * ease.soft(Math.min(1, Math.max(0, t - 1.2) / (T - 1.6))));
        if (u > inside && !was) {
          was = 1;
          P.area = 'room';
          a.inAir();
          ui.cls('out', false);
        }
      },
      u => (u < 0.5 ? 2 * u * u * (1 - 0.0 * u) : 1 - 2 * (1 - u) * (1 - u)),
    );
    ui.cls('out', false);
    P.area = 'room';
    if (!was) a.inAir();
    await around;
  });
  ui.cls('cap', false);
  if (sc.t !== S1) sc.day(S1);
  ui.say('');
  home(a);
}
// where you stand when you come in
export function home(a) {
  const P = a.P;
  a.intro = false;
  P.area = 'room';
  a.inAir();
  P.stand(0, 2.25, 'room');
  P.yaw = P.yawT = 0;
  P.pitch = P.pitchT = -0.015;
  P.fov = P.fovT = a.fit(56);
  a.mode('walk');
  a.ui.cls('quiet', false);
}
