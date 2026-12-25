// Where everything stands. One place for all measures, so that the light, the walls and your feet agree.
export const H = {
  hx: 2.95,
  z0: -1.15,
  z1: 4.35,
  R: 1.52,
  cy: 1.74,
  port: { y: 1.6, z: 1.3, r: 0.42 },
  door: { z: 2.92, w: 1.1, h: 2.06 },
  lock: { x0: 3.0, x1: 5.15, hz: 0.8, h: 2.36 },
  ground: -0.25,
};
// where the light in the air of the room and the airlock was measured, for the animals and for you: first point, last point, how many
export const AIR = { x: [-2.4, 4.95, 15], y: [0.18, 1.06, 3], z: [-0.75, 4.05, 11] };
export const PLACE = {
  house: [0, 1.6],
  porch: [6.3, 2.92],
  chair: [3.3, -7.4],
  scope: [5.5, -8.6],
  rover: [9.4, 7.0],
  golf: [-13.5, -11],
  drop: [12.5, -14],
  rocket: [25, -21],
  dish: [-9.6, -4.2],
  solar: [-9.5, 5.5],
  bot: [-3, -9.2],
  plaque: [7.6, -0.6],
  duck: [-31, -30],
  helm: [-1.3, -14.5],
};
// seven places for small houses, on a part of a circle around the wheel. x, z, and the way they look
export const PODS = Array.from({ length: 7 }, (_, i) => {
  const a = (i - 3) * 0.18;
  return [-1.4 + 7 * Math.sin(a), -13.4 - 7 * Math.cos(a), -a];
});
export const DUCKY = -0.55,
  ROVERY = 0;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
// a bank of moon dust, pushed against the house on the morning side and behind it
export const bank = (x, z) => {
  const dx = Math.max(-3.25 - x, 0, x - 3.25),
    dz = Math.max(-0.7 - z, 0, z - 4.75),
    d = Math.hypot(dx, dz);
  if (d > 4.6 || (d === 0 && x > -3.25 && x < 3.25 && z > -0.7 && z < 4.75)) return 0;
  const side = Math.max(ss(-2.2, -3.4, x) * ss(-1.7, 0.5, z), ss(4.4, 5.6, z) * ss(3.6, 1.6, x));
  return 1.32 * side * ss(4.6, 0.3, d) * ss(0.05, 0.45, d);
};
// the shape of the room, cut across: a soft square. u runs once around, from the middle of the floor
const sg = (v, k) => Math.sign(v) * Math.abs(v) ** k;
export const cut = (u, q = 1, g = 0) => {
  const a = Math.PI * (1.5 - 2 * u),
    s = Math.sin(a),
    k = s < 0 ? 0.4 : 0.6;
  return [(H.hx + g) * sg(Math.cos(a), k) * q, Math.max(-0.02 - g, 1.7 + (1.86 + g) * sg(s, k) * q)];
};
