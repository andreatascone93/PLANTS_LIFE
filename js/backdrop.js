// Sfondi dipinti: una serra con la finestra ad arco e il cielo dell'ora che è.
import { makeBlade } from './blades.js';

const SKY = {
  notte: ['#1b4460', '#6fae9f', '#458f78', '#377c68'], alba: ['#ffd0a8', '#d9efc4', '#8cc48c', '#5fa579'],
  giorno: ['#a9e0e6', '#e6f7d2', '#93cf8a', '#62ab74'], sera: ['#f7a27c', '#fbe0a6', '#7fae79', '#4d8c69'],
};
export const momentOf = (h) => (h < 6 || h >= 20 ? 'notte' : h < 9 ? 'alba' : h < 17 ? 'giorno' : 'sera');
const WALL = {
  gouache: { wall: '#a8d3a0', wall2: '#93c391', frame: '#f1f5dc', frame2: '#c9d9b0', plank: '#a8683f', plank2: '#7d4a2b', leaf: ['#5fa66f', '#3f8a5c', '#2a704c'] },
  erbario: { wall: '#e6eed2', wall2: '#dbe6c3', frame: '#f8faee', frame2: '#c5d2ad', plank: '#c3a477', plank2: '#94774c', leaf: ['#c0d6a8', '#a7c592', '#8bb07d'], ink: '#24352a' },
  fiaba: { wall: '#c9efa4', wall2: '#b6e48d', frame: '#fffbe6', frame2: '#dff0b8', plank: '#f0a35e', plank2: '#cb7a3a', leaf: ['#8fd67a', '#67c06a', '#43a65f'], ink: '#0f3b2c' },
};

function leaf(c, kind, x, y, len, a, fill, ink) {
  const b = makeBlade(kind, Math.floor(x * 7 + y * 3 + len)), k = Math.cos(a), q = Math.sin(a);
  const m = ([u, v]) => [x + (u * k - v * q) * len, y + (u * q + v * k) * len];
  c.beginPath();
  for (const p of [...b.out, ...b.holes]) { p.forEach((t, i) => { const [X, Y] = m(t); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); }
  c.fillStyle = fill; c.fill('evenodd');
  if (ink) { c.strokeStyle = ink; c.lineWidth = 1; c.globalAlpha = 0.35; c.stroke(); c.globalAlpha = 1; }
}

export function paintBackdrop(c, w, h, style, hour, floor) {
  const W = WALL[style], S = SKY[momentOf(hour)], y0 = h * floor;
  c.fillStyle = W.wall; c.fillRect(0, 0, w, h);
  c.fillStyle = W.wall2; for (let x = 0; x < w; x += 46) c.fillRect(x, 0, 23, h);
  // finestra
  const ww = Math.min(w * 0.72, h * 0.95), x0 = (w - ww) / 2, top = h * 0.05, base = y0 - h * 0.1, R = ww / 2;
  const arch = (d) => { c.beginPath(); c.moveTo(x0 - d, base + d); c.lineTo(x0 - d, top + R * 0.75); c.bezierCurveTo(x0 - d, top - d + R * 0.05, x0 + R * 0.5, top - d, x0 + R, top - d); c.bezierCurveTo(x0 + ww - R * 0.5, top - d, x0 + ww + d, top - d + R * 0.05, x0 + ww + d, top + R * 0.75); c.lineTo(x0 + ww + d, base + d); c.closePath(); };
  const f = Math.max(7, w * 0.018);
  arch(f + 3); c.fillStyle = W.frame2; c.fill(); if (W.ink) { c.strokeStyle = W.ink; c.lineWidth = style === 'fiaba' ? 2.5 : 1; c.stroke(); }
  arch(f); c.fillStyle = W.frame; c.fill();
  c.save(); arch(0); c.clip();
  const g = c.createLinearGradient(0, top, 0, base); g.addColorStop(0, S[0]); g.addColorStop(1, S[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const night = momentOf(hour) === 'notte';
  c.fillStyle = night ? '#f6f3d0' : '#fff8d6'; c.beginPath(); c.arc(x0 + ww * 0.76, top + h * 0.17, h * (night ? 0.035 : 0.05), 0, 7); c.fill();
  if (night) { c.fillStyle = '#eaf4df'; for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(x0 + ((i * 97) % 100) / 100 * ww, top + ((i * 53) % 60) / 100 * h * 0.7, 0.9 + (i % 3) * 0.4, 0, 7); c.fill(); } }
  for (const [j, k] of [[2, 0.3], [3, 0.17]]) {
    c.fillStyle = S[j]; c.beginPath(); c.moveTo(x0, base);
    for (let i = 0; i <= 9; i++) { const X = x0 + ww * i / 9, Y = base - h * (k + 0.06 * Math.sin(i * 2.3 + j * 2)); c.quadraticCurveTo(X - ww / 18, Y - h * 0.06, X, Y); }
    c.lineTo(x0 + ww, base); c.fill();
  }
  c.strokeStyle = W.frame; c.lineWidth = f * 0.7; c.beginPath();
  for (const t of [1 / 3, 2 / 3]) { c.moveTo(x0 + ww * t, 0); c.lineTo(x0 + ww * t, base); }
  c.moveTo(x0, top + (base - top) * 0.45); c.lineTo(x0 + ww, top + (base - top) * 0.45); c.stroke();
  c.restore();
  // fogliame ai lati
  const L = Math.min(w, h) * 0.34;
  for (const s of [0, 1]) {
    const X = (d) => (s ? w - d : d), A = (a) => (s ? Math.PI - a : a);
    leaf(c, 'monstera', X(-L * 0.3), h * 0.1, L * 1.05, A(0.5), W.leaf[0], W.ink);
    leaf(c, ['simple', { shape: 'paddle', veins: 0 }], X(-L * 0.42), h * 0.42, L * 0.9, A(0.15), W.leaf[1], W.ink);
    leaf(c, 'monstera', X(-L * 0.45), h * 0.68, L * 0.9, A(-0.15), W.leaf[2], W.ink);
  }
  // mensola
  c.fillStyle = W.plank; c.fillRect(0, y0 - h * 0.035, w, h);
  c.fillStyle = W.plank2; c.fillRect(0, y0 + h * 0.028, w, h);
  c.globalAlpha = 0.25; c.fillStyle = W.plank2; for (let x = 20; x < w; x += 130) c.fillRect(x, y0 - h * 0.012, 70, 1.6); c.globalAlpha = 1;
  if (W.ink) { c.strokeStyle = W.ink; c.lineWidth = style === 'fiaba' ? 2.5 : 1; c.beginPath(); for (const y of [y0 - h * 0.035, y0 + h * 0.028]) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke(); }
}
