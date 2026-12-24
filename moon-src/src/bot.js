// Makes a robot move: where it stands, where it looks, arms, legs, blinking.
import * as THREE from 'three';
const M = () => new THREE.Matrix4(),
  E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  A = M(),
  B = M(),
  C = M(),
  J = M(),
  PI = Math.PI;
const JOINT = {
  Body: [0, 0.2, 0],
  Head: [0, 0.49, 0],
  Eyes: [0, 0.49, 0],
  ArmL: [-0.172, 0.405, 0],
  ArmR: [0.172, 0.405, 0],
  LegL: [-0.075, 0.2, 0],
  LegR: [0.075, 0.2, 0],
};
export class Bot {
  // small: the world it was built in. home: where it was built
  constructor(small, name, x, y, z, ry, s) {
    this.sm = small;
    this.n = name;
    this.home = M()
      .compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))
      .invert();
    Object.assign(this, {
      x,
      y,
      z,
      yaw: ry,
      s,
      tilt: 0,
      roll: 0,
      head: [0, 0, 0],
      armL: [0, 0, 0],
      armR: [0, 0, 0],
      legL: 0,
      legR: 0,
      lid: 1,
      squash: 1,
      t: Math.random() * 9,
      blink: 2,
      act: null,
    });
  }
  put() {
    A.compose(
      P.set(this.x, this.y, this.z),
      Q.setFromEuler(E.set(this.tilt, this.yaw, this.roll, 'YXZ')),
      S.set(this.s / Math.sqrt(this.squash), this.s * this.squash, this.s / Math.sqrt(this.squash)),
    );
    const one = (k, r, extra) => {
      const g = this.sm.parts[this.n + k];
      if (!g) return;
      const j = JOINT[k];
      B.makeTranslation(j[0], j[1], j[2]);
      C.makeRotationFromEuler(E.set(r[0], r[1], r[2], 'YXZ'));
      J.copy(B)
        .multiply(C)
        .multiply(B.makeTranslation(-j[0], -j[1], -j[2]));
      if (extra) J.multiply(extra);
      g.matrix.copy(A).multiply(J).multiply(this.home);
      g.matrixWorldNeedsUpdate = true;
    };
    one('Body', [0, 0, 0]);
    one('Head', this.head);
    const e = this.lid;
    B.makeTranslation(0, 0.632, 0);
    one(
      'Eyes',
      this.head,
      M()
        .makeTranslation(0, 0.632 * (1 - e), 0)
        .multiply(C.makeScale(1, Math.max(0.04, e), 1))
        .clone(),
    );
    one('ArmL', this.armL);
    one('ArmR', this.armR);
    one('LegL', [this.legL, 0, 0]);
    one('LegR', [this.legR, 0, 0]);
  }
  // look at a point, softly
  lookAt(p, dt, k = 5) {
    const dx = p.x - this.x,
      dz = p.z - this.z,
      y = Math.atan2(dx, dz) - this.yaw,
      w = y - 2 * PI * Math.round(y / (2 * PI)),
      d = Math.hypot(dx, dz),
      q = 1 - Math.exp(-dt * k),
      ty = Math.max(-1.15, Math.min(1.15, w)),
      tp = -Math.atan2(p.y - (this.y + 0.6 * this.s), d) * 0.8;
    this.head[1] += (ty - this.head[1]) * q;
    this.head[0] += (Math.max(-0.6, Math.min(0.5, tp)) - this.head[0]) * q;
    this.off = w;
  }
  idle(dt, t) {
    this.t += dt;
    this.blink -= dt;
    if (this.blink < 0) this.blink = 2 + Math.random() * 4;
    this.lid = this.blink < 0.14 ? Math.abs(this.blink / 0.07 - 1) : 1;
    this.head[2] = Math.sin(this.t * 0.9) * 0.05;
    if (!this.act) {
      this.armL[0] = Math.sin(this.t * 1.3) * 0.08;
      this.armR[0] = Math.sin(this.t * 1.3 + 1) * 0.08;
      this.armL[2] *= 0.9;
      this.armR[2] *= 0.9;
      this.squash = 1 + Math.sin(this.t * 1.8) * 0.012;
    }
  }
  // short moves: wave, hop, nod, dance
  do(name, s = 1.6) {
    this.act = { name, t: 0, s };
  }
  acting(dt, g = 1.62) {
    const a = this.act;
    if (!a) return 0;
    a.t += dt;
    const k = a.t / a.s,
      w = Math.min(1, Math.min(a.t, a.s - a.t) * 5);
    let up = 0;
    if (a.name === 'wave') {
      this.armR[2] = 2.45 * w;
      this.armR[0] = 0;
      this.armR[1] = 0;
      this.armR[2] += Math.sin(a.t * 11) * 0.32 * w;
    } else if (a.name === 'hop') {
      const v = (g * a.s) / 2;
      up = Math.max(0, v * a.t - (g * a.t * a.t) / 2);
      this.armL[2] = -1.7 * w;
      this.armR[2] = 1.7 * w;
      this.legL = -0.3 * w;
      this.legR = 0.3 * w;
    } else if (a.name === 'nod') {
      this.head[0] = Math.sin(a.t * 9) * 0.22 * w;
    } else if (a.name === 'dance') {
      this.roll = Math.sin(a.t * 7) * 0.16 * w;
      this.armL[2] = (-1.4 + Math.sin(a.t * 7) * 0.9) * w;
      this.armR[2] = (1.4 + Math.sin(a.t * 7) * 0.9) * w;
      up = Math.abs(Math.sin(a.t * 7)) * 0.07 * this.s;
      this.head[2] = Math.sin(a.t * 7 + 1) * 0.2 * w;
    }
    if (k >= 1) {
      this.act = null;
      this.legL = this.legR = this.roll = 0;
      this.armL[1] = this.armR[1] = 0;
    }
    return up;
  }
}
