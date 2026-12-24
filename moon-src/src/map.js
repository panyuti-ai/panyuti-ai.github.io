// The map of the place, drawn from the real heights. It grows when somebody draws new ground.
import { PLACE } from './plan.js';
let ground = null;
export function drawMap(sc, o) {
  const u = sc.un,
    N = sc.builtN;
  let far = u.z + u.r;
  for (let i = 0; i < sc.built.length; i++)
    if (sc.built[i] > 60) {
      far = u.z - u.r + ((Math.floor(i / N) + 0.5) / N) * u.r * 2;
      break;
    }
  const X0 = -42,
    X1 = 42,
    Z1 = 17,
    Z0 = Math.max(u.z - u.r - 6, Math.min(u.z + u.r - 15, far - 9)),
    k = 9,
    W = Math.round((X1 - X0) * k),
    H = Math.round((Z1 - Z0) * k),
    t = 3,
    w = Math.round(W / t),
    h = Math.round(H / t);
  if (!ground || ground.height !== h) {
    ground = document.createElement('canvas');
    ground.width = w;
    ground.height = h;
    const g = ground.getContext('2d'),
      im = g.createImageData(w, h),
      a = new Float32Array((w + 1) * (h + 1));
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) a[j * (w + 1) + i] = sc.ter.height(X0 + (i * t) / k, Z0 + (j * t) / k);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const q = j * (w + 1) + i,
          dx = (a[q + 1] - a[q]) / (t / k),
          dz = (a[q + w + 1] - a[q]) / (t / k),
          s = Math.max(96, Math.min(246, 204 + dx * 150 + dz * 56));
        im.data.set([s * 0.97, s * 0.985, s, 255], (j * w + i) * 4);
      }
    g.putImageData(im, 0, 0);
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    X = x => (x - X0) * k,
    Y = z => (z - Z0) * k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(ground, 0, 0, W, H);
  g.save();
  g.beginPath();
  g.arc(X(u.x), Y(u.z), u.r * k, 0, 7);
  g.clip();
  const im = document.createElement('canvas');
  im.width = im.height = N;
  const ig = im.getContext('2d'),
    d = ig.createImageData(N, N);
  for (let i = 0; i < sc.built.length; i++) d.data.set([12, 34, 74, 255 - sc.built[i]], i * 4);
  ig.putImageData(d, 0, 0);
  g.drawImage(im, X(u.x - u.r), Y(u.z - u.r), u.r * 2 * k, u.r * 2 * k);
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = 'rgba(70,150,255,.28)';
  g.lineWidth = 1;
  for (let i = -70; i <= 70; i += 5) {
    g.beginPath();
    g.moveTo(X(u.x + i), 0);
    g.lineTo(X(u.x + i), H);
    g.moveTo(0, Y(u.z + i));
    g.lineTo(W, Y(u.z + i));
    g.stroke();
  }
  g.restore();
  // every name looks for a free place around its dot
  const taken = [],
    hits = b =>
      b[0] < 4 || b[2] > W - 4 || b[1] < 4 || b[3] > H - 4 || taken.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]);
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const dot = (x, z, r, f, s) => {
      g.beginPath();
      g.arc(X(x), Y(z), r, 0, 7);
      g.fillStyle = f;
      g.fill();
      if (s) {
        g.lineWidth = 4;
        g.strokeStyle = s;
        g.stroke();
      }
    },
    names = [],
    name = (s, x, z, r, f = 27) => {
      taken.push([X(x) - r, Y(z) - r, X(x) + r, Y(z) + r]);
      names.push([s, x, z, r, f]);
    };
  g.fillStyle = '#17202c';
  g.beginPath();
  g.roundRect(X(-3.2), Y(-1.2), 6.4 * k, 6.2 * k, 16);
  g.fill();
  g.fillRect(X(3), Y(2.1), 2.2 * k, 1.6 * k);
  taken.push([X(-3.2), Y(-1.2), X(5.2), Y(5)]);
  g.strokeStyle = 'rgba(216,95,28,.85)';
  g.lineWidth = 4;
  g.setLineDash([11, 10]);
  g.beginPath();
  g.moveTo(X(5.4), Y(2.9));
  sc.lampAt.forEach(l => g.lineTo(X(l.x), Y(l.z)));
  g.stroke();
  g.setLineDash([]);
  const y = o.you;
  names.push(['You', y.x, y.z, 24, 28]);
  taken.push([X(y.x) - 20, Y(y.z) - 20, X(y.x) + 20, Y(y.z) + 20]);
  names.push(['Home', 0, 1.9, 36, 32]);
  sc.lampAt.forEach((l, i) => {
    dot(l.x, l.z, 11, l.on === 1 ? '#ffb43a' : '#eceff3', '#d85f1c');
    name(o.lamps[i], l.x, l.z, 13);
  });
  for (const [n, s] of [
    ['chair', 'Stars'],
    ['golf', 'Golf'],
    ['helm', 'Wheel'],
    ['drop', 'Hammer'],
    ['rocket', 'Rocket'],
    ['dish', 'Dish'],
    ['duck', 'Duck'],
  ]) {
    const [x, z] = PLACE[n];
    dot(x, z, 9, '#1c5fa8');
    name(s, x, z, 10);
  }
  dot(o.rover.x, o.rover.z, 10, '#d8643c');
  name('Rover', o.rover.x, o.rover.z, 11);
  for (const [s, x, z, r, f] of names) {
    g.font = `${f}px B6, sans-serif`;
    const tw = g.measureText(s).width,
      cx = X(x),
      cy = Y(z),
      e = 7,
      L = [
        [cx + r + e, cy],
        [cx - r - e - tw, cy],
        [cx - tw / 2, cy + r + f * 0.62],
        [cx - tw / 2, cy - r - f * 0.62],
        [cx + r * 0.8, cy + r + f * 0.5],
        [cx - r * 0.8 - tw, cy + r + f * 0.5],
        [cx + r * 0.8, cy - r - f * 0.5],
        [cx - r * 0.8 - tw, cy - r - f * 0.5],
      ],
      q = L.find(([a, b]) => !hits([a - 3, b - f * 0.5, a + tw + 3, b + f * 0.5])) || (s === 'You' || s === 'Home' ? L[0] : null);
    if (!q) continue;
    taken.push([q[0] - 3, q[1] - f * 0.5, q[0] + tw + 3, q[1] + f * 0.5]);
    g.textAlign = 'left';
    g.lineWidth = 7;
    g.strokeStyle = 'rgba(236,239,243,.9)';
    g.strokeText(s, ...q);
    g.fillStyle = '#17202c';
    g.fillText(s, ...q);
  }
  g.font = '34px B6, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#cfe4ff';
  if (Y(u.z + u.r - 8) > 30) g.fillText('Not drawn yet', X(u.x), Math.min(Y(u.z + u.r - 9), Math.max(40, Y(far - 5))));
  g.save();
  g.translate(X(y.x), Y(y.z));
  g.rotate(-y.yaw);
  g.fillStyle = '#e8401f';
  g.strokeStyle = '#fff';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, -23);
  g.lineTo(16, 17);
  g.lineTo(0, 8);
  g.lineTo(-16, 17);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  return c.toDataURL('image/jpeg', 0.88);
}
