// A postcard of what you see right now.
export function postcard(cv, name) {
  const W = 1500,
    H = 1000,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f4efe3';
  g.fillRect(0, 0, W, H);
  const x = 38,
    y = 38,
    w = W - 76,
    h = 760,
    k = Math.max(w / cv.width, h / cv.height),
    sw = w / k,
    sh = h / k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, x, y, w, h);
  g.fillStyle = '#17202c';
  g.font = '64px Hand, cursive';
  g.textBaseline = 'alphabetic';
  g.fillText('Greetings from the Moon', 44, 884);
  g.font = '25px B6, sans-serif';
  g.fillStyle = '#4c586a';
  g.fillText('Far from everything. Close to the question.', 46, 932);
  g.fillText(
    `${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, at the home of ${name}`,
    46,
    966,
  );
  // stamp
  g.save();
  g.translate(W - 236, 742);
  g.rotate(0.045);
  g.fillStyle = '#fffdf7';
  const sWd = 168,
    sHt = 212;
  g.beginPath();
  g.rect(0, 0, sWd, sHt);
  g.fill();
  g.fillStyle = '#f4efe3';
  for (let i = 0; i <= 12; i++)
    for (const q of [0, sHt]) {
      g.beginPath();
      g.arc((i * sWd) / 12, q, 5, 0, 7);
      g.fill();
    }
  for (let i = 1; i < 15; i++)
    for (const q of [0, sWd]) {
      g.beginPath();
      g.arc(q, (i * sHt) / 15, 5, 0, 7);
      g.fill();
    }
  g.fillStyle = '#0d1a30';
  g.fillRect(15, 15, sWd - 30, sHt - 30);
  g.save();
  g.beginPath();
  g.rect(15, 15, sWd - 30, sHt - 30);
  g.clip();
  g.fillStyle = '#c9d0d8';
  g.beginPath();
  g.arc(84, 236, 104, 0, 7);
  g.fill();
  g.fillStyle = '#4f9be0';
  g.beginPath();
  g.arc(98, 66, 24, 0, 7);
  g.fill();
  g.fillStyle = '#eef6ff';
  g.beginPath();
  g.ellipse(92, 58, 13, 5, 0.5, 0, 7);
  g.fill();
  g.fillStyle = '#ffd27a';
  g.beginPath();
  g.arc(62, 146, 15, PI2 / 2, PI2);
  g.fill();
  g.fillRect(47, 146, 30, 7);
  g.restore();
  g.fillStyle = '#fffdf7';
  g.font = '700 21px B6, sans-serif';
  g.fillText('1/6 g', 24, 42);
  g.restore();
  g.save();
  g.translate(W - 300, 868);
  g.rotate(-0.16);
  g.strokeStyle = 'rgba(28,60,110,.62)';
  g.fillStyle = 'rgba(28,60,110,.62)';
  g.lineWidth = 4;
  for (const r of [66, 48]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  }
  g.font = '700 17px B6, sans-serif';
  g.textAlign = 'center';
  g.fillText('MOON', 0, -3);
  g.fillText('77° N', 0, 19);
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    for (let q = 0; q <= 20; q++) g.lineTo(74 + q * 8, -30 + i * 20 + Math.sin(q * 0.9) * 5);
    g.stroke();
  }
  g.restore();
  return c.toDataURL('image/jpeg', 0.9);
}
const PI2 = Math.PI * 2;
