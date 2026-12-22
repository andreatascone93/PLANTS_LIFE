// Forme delle foglie, descritte in coordinate (u, v): u corre lungo la nervatura
// centrale (0 = attacco, 1 = punta), v è la distanza laterale in unità di lunghezza.
// Il motore le piega poi lungo una spina curva, così ogni foglia può afflosciarsi.

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a, b, t) => a + (b - a) * t;

function catmull(pts, per = 6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t +
        (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Taglia gli angoli: ammorbidisce un poligono chiuso.
function chaikin(p, times = 1) {
  for (let n = 0; n < times; n++) {
    const o = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      o.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)], [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]);
    }
    p = o;
  }
  return p;
}

const mirror = (p) => p.map(([u, v]) => [u, -v]);
const close = (half) => half.concat(mirror(half).reverse().slice(1, -1));

function halfWidth(half) {
  return (u) => {
    let best = 0;
    for (let i = 0; i < half.length - 1; i++) {
      const [a, b] = [half[i], half[i + 1]];
      const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
      if (u >= lo && u <= hi && hi > lo) best = Math.max(best, lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])));
    }
    return best;
  };
}

// Mezzo contorno per ogni forma base.
const HALF = {
  heart: [[0, 0], [-0.1, 0.07], [-0.2, 0.2], [-0.13, 0.36], [0.1, 0.45], [0.38, 0.4], [0.68, 0.23], [0.88, 0.07], [1, 0]],
  wideheart: [[0.02, 0], [-0.13, 0.05], [-0.27, 0.17], [-0.24, 0.35], [-0.02, 0.48], [0.28, 0.47], [0.58, 0.32], [0.84, 0.11], [1, 0]],
  pothos: [[0, 0], [-0.07, 0.08], [-0.12, 0.2], [-0.03, 0.34], [0.2, 0.39], [0.48, 0.33], [0.76, 0.18], [0.92, 0.05], [1, 0]],
  oblong: [[0, 0], [0.02, 0.08], [0.12, 0.2], [0.35, 0.27], [0.6, 0.24], [0.82, 0.13], [0.94, 0.04], [1, 0]],
  ellipse: [[0, 0], [0.05, 0.1], [0.22, 0.22], [0.5, 0.27], [0.76, 0.21], [0.93, 0.08], [1, 0]],
  lance: [[0, 0], [0.06, 0.06], [0.25, 0.135], [0.5, 0.145], [0.76, 0.085], [0.93, 0.025], [1, 0]],
  paddle: [[0, 0], [0.02, 0.1], [0.12, 0.2], [0.4, 0.235], [0.7, 0.2], [0.92, 0.09], [1, 0]],
  fiddle: [[0, 0], [0.02, 0.1], [0.14, 0.19], [0.32, 0.17], [0.5, 0.26], [0.72, 0.34], [0.9, 0.23], [1, 0]],
  round: [[-0.02, 0], [0, 0.22], [0.14, 0.41], [0.42, 0.51], [0.74, 0.43], [0.94, 0.2], [1, 0]],
  arrow: [[0.04, 0], [-0.1, 0.07], [-0.33, 0.2], [-0.27, 0.28], [0.02, 0.3], [0.35, 0.24], [0.7, 0.11], [1, 0]],
  leaflet: [[0, 0], [0.12, 0.13], [0.4, 0.2], [0.72, 0.13], [1, 0]],
  thin: [[0, 0], [0.12, 0.05], [0.45, 0.065], [0.8, 0.035], [1, 0]],
  strap: [[0, 0.045], [0.12, 0.05], [0.4, 0.062], [0.7, 0.048], [0.92, 0.016], [1, 0]],
  sword: [[0, 0.06], [0.15, 0.068], [0.45, 0.085], [0.75, 0.07], [0.94, 0.025], [1, 0]],
  cuore: [[0, 0], [0.16, 0.13], [0.46, 0.37], [0.78, 0.49], [1, 0.38], [1.05, 0.17], [0.9, 0]],
  baston: [[0, 0.04], [0.3, 0.05], [0.7, 0.046], [0.93, 0.028], [1, 0]],
  aloe: [[0, 0.13], [0.15, 0.125], [0.45, 0.095], [0.75, 0.05], [1, 0]],
};

function laterals(hw, n, { from = 0.04, to = 0.82, fwd = 0.16, reach = 0.9, basal = 0 } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const u0 = lerp(from, to, i / (n - 1));
    const u1 = Math.min(0.97, u0 + fwd * (1 - i / n * 0.35));
    const v1 = hw(u1) * reach;
    for (const s of [1, -1]) {
      out.push([[u0, 0], [lerp(u0, u1, 0.42), s * v1 * 0.4], [lerp(u0, u1, 0.78), s * v1 * 0.76], [u1, s * v1]]);
    }
  }
  // Nervature che scendono nei lobi alla base delle foglie a cuore.
  for (let i = 0; i < basal; i++) {
    const k = (i + 1) / basal;
    const u1 = lerp(0.04, -0.17, k), v1 = lerp(0.42, 0.2, k);
    for (const s of [1, -1]) out.push([[0.02, 0], [lerp(0.02, u1, 0.35), s * v1 * 0.48], [u1, s * v1]]);
  }
  return out;
}

function blob(r, u, v, ru, rv, n = 7, skew = 0.5) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = 0.65 + r() * 0.6;
    const du = Math.cos(a) * ru * k, dv = Math.sin(a) * rv * k;
    p.push([u + du + Math.abs(v + dv) * 0 + dv * skew * Math.sign(v || 1), v + dv]);
  }
  return p;
}

function base(shape, scaleV = 1, per = 6) {
  const half = catmull(HALF[shape].map(([u, v]) => [u, v * scaleV]), per);
  return { half, hw: halfWidth(half), out: [close(half)] };
}

// Contorno con tagli profondi fra una nervatura e l'altra (monstera).
function cutOutline(half, hw, n, depth, r) {
  const res = [];
  for (const s of [1, -1]) {
    const pts = [];
    const cuts = [];
    for (let i = 0; i < n; i++) {
      const u0 = lerp(-0.02, 0.6, i / (n - 1)) + (r() - 0.5) * 0.02;
      const u1 = u0 + 0.15;
      const target = [u1, hw(u1)];
      let k = 0, bd = 9;
      half.forEach((p, j) => { const d = Math.hypot(p[0] - target[0], p[1] - target[1]); if (d < bd) { bd = d; k = j; } });
      cuts.push({ k, u0, f: lerp(1, 1 - depth, 0.75 + r() * 0.35) });
    }
    for (let k = 0; k < half.length; k++) {
      const c = cuts.find((q) => q.k === k);
      if (!c) { if (!cuts.some((q) => Math.abs(q.k - k) === 1)) pts.push(half[k]); continue; }
      const m = half[k];
      const inner = [lerp(c.u0 + 0.02, m[0], c.f), m[1] * c.f];
      const L = Math.hypot(m[0] - inner[0], m[1] - inner[1]) || 1;
      const nx = -(m[1] - inner[1]) / L, ny = (m[0] - inner[0]) / L;
      // Fessura a goccia: stretta all'interno, aperta verso il bordo.
      const g = 0.017, G = 0.03;
      pts.push([m[0] + nx * G, m[1] + ny * G], [inner[0] + nx * g, inner[1] + ny * g],
        [inner[0] - (m[0] - inner[0]) * 0.06, inner[1] - (m[1] - inner[1]) * 0.06],
        [inner[0] - nx * g, inner[1] - ny * g], [m[0] - nx * G, m[1] - ny * G]);
    }
    res.push(s > 0 ? pts : mirror(pts).reverse().slice(1, -1));
  }
  return chaikin(res[0].concat(res[1]), 1);
}

function serrated(len, w, teeth) {
  const h = [[0, 0]];
  for (let i = 1; i <= teeth; i++) {
    const t = i / (teeth + 1);
    const ww = w * Math.sin(Math.PI * Math.pow(t, 0.8)) ;
    h.push([len * (t - 0.012), ww * 0.8], [len * (t + 0.035), ww * 1.08]);
  }
  h.push([len, 0]);
  return h;
}

const rot = (p, a) => p.map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]);

function palmate(angles, lens, w, teeth) {
  const out = [], veins = [], patches = [];
  angles.forEach((a, i) => {
    const h = serrated(lens[i], w * (0.55 + 0.45 * lens[i]), teeth);
    out.push(rot(close(h), a));
    veins.push(rot([[0, 0], [lens[i] * 0.93, 0]], a));
    patches.push({ c: 'shade', p: rot(mirror(h), a) });
  });
  return { out, veins, patches, holes: [], mid: null };
}

const make = {
  monstera(r, { cuts = 5, depth = 0.6, vari = 0, shape = 'wideheart', holes: pierced = 1, sector = 0 } = {}) {
    const b = base(shape, shape === 'wideheart' ? 1.04 : 1.5, 7);
    const out = cuts > 1 ? cutOutline(b.half, b.hw, cuts, depth, r) : b.out[0];
    const holes = [];
    if (cuts > 3 && pierced) for (let i = 0; i < cuts - 1; i++) for (const s of [1, -1]) {
      if (r() < 0.2) continue;
      const u = lerp(0.13, 0.55, i / (cuts - 2));
      const c = [];
      for (let k = 0; k < 8; k++) { const a = -k / 8 * Math.PI * 2; c.push([Math.cos(a) * 0.042, Math.sin(a) * 0.018]); }
      holes.push(rot(c, s * 0.95).map(([x, y]) => [x + u, y + s * 0.08]));
    }
    const patches = [];
    if (vari) {
      // Thai Constellation: settori color crema più una "via lattea" di puntini.
      const sectors = 1 + Math.floor(r() * 3);
      for (let i = 0; i < sectors; i++) {
        const s = r() < 0.5 ? 1 : -1, u = r() * 0.6 - 0.05, w = 0.08 + r() * 0.13;
        patches.push({ c: 'patch', p: [[u, 0], [u + w * 0.5, s * 0.16], [u + 0.12, s * 0.33], [u + 0.2, s * 0.6], [u + 0.2 + w, s * 0.58], [u + w * 1.4, s * 0.25], [u + w, 0]] });
      }
      if (sector) { // Albo: mezze foglie e grandi campiture bianche
        const s = r() < 0.5 ? 1 : -1, k = r();
        patches.push({ c: 'patch', p: k < 0.45 ? [[-0.4, 0], [-0.4, s * 0.7], [1, s * 0.7], [1, 0]] : [[0.15, 0], [-0.1, s * 0.3], [0.3, s * 0.7], [0.8, s * 0.6], [0.6, 0]] });
      }
      const n = sector ? 18 : 74;
      for (let i = 0; i < n; i++) {
        const u = r() * 1.12 - 0.2, v = (r() * 2 - 1) * 0.48;
        const k = Math.pow(r(), 3.2);
        const q = 0.006 + k * 0.045;
        patches.push({ c: r() < 0.75 ? 'patch' : 'patch2', p: blob(r, u, v, q * 1.35, q, 6, 0.5) });
      }
    }
    return { out: [out], holes, mid: [[0.02, 0], [0.97, 0]], veins: laterals(b.hw, Math.max(6, cuts + 1), { from: 0.03, to: 0.76, reach: 0.86, basal: 2 }), patches };
  },
  adansonii(r) {
    const b = base('pothos', 1.05), holes = [];
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) {
      const u = 0.08 + i * 0.14, h = b.hw(u + 0.12), L = 0.1 * (h / 0.36) + 0.02, c = [];
      for (let k = 0; k < 9; k++) { const a = -k / 9 * Math.PI * 2; c.push([Math.cos(a) * L, Math.sin(a) * (0.026 + r() * 0.006)]); }
      holes.push(rot(c, s * 1.05).map(([x, y]) => [x + u + 0.07, y + s * h * 0.47]));
    }
    return { out: b.out, holes, mid: [[0, 0], [0.96, 0]], veins: laterals(b.hw, 6, { reach: 0.9, from: 0, to: 0.7 }), patches: [] };
  },
  // Margine di un colore e centro di un altro; `inner` aggiunge un cuore scuro.
  bordo(r, { shape = 'ellipse', w = 1, k = 0.66, inner = 0 } = {}) {
    const b = base(shape, w), c = shape === 'oblong' || shape === 'ellipse' ? 0.5 : 0.36;
    const zone = (q) => b.out[0].map(([u, v]) => { const j = q * (0.94 + r() * 0.12); return [c + (u - c) * j, v * j]; });
    const patches = [{ c: 'patch', p: zone(k) }]; if (inner) patches.push({ c: 'patch2', p: zone(inner) });
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], veins: laterals(b.hw, 6, { reach: 0.86, basal: shape.includes('heart') ? 1 : 0 }), patches };
  },
  caladium(r) {
    const b = make.bordo(r, { shape: 'heart', w: 0.95, k: 0.8 });
    for (let i = 0; i < 16; i++) { const u = r() * 0.8 - 0.1, v = (r() - 0.5) * 0.66, q = 0.01 + r() * 0.018; b.patches.push({ c: 'base', p: blob(r, u, v, q * 1.4, q, 6, 0.4) }); }
    return { ...b, bold: 1.7 };
  },
  // Macchioline argentate sparse.
  argento(r, { shape = 'heart', w = 1 } = {}) {
    const b = base(shape, w), patches = [];
    for (let i = 0; i < 52; i++) { const u = r() * 0.95 - 0.08, v = (r() * 2 - 1) * b.hw(u) * 0.9, q = 0.007 + Math.pow(r(), 2) * 0.026; patches.push({ c: r() < 0.7 ? 'patch' : 'patch2', p: blob(r, u, v, q * 1.7, q, 6, 0.5) }); }
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], veins: [], patches };
  },
  // Righe: lungo le nervature, per il lungo (along) o a fasce trasversali (bands).
  righe(r, { shape = 'ellipse', w = 1, thin = 0, along = 0, bands = 0, two = 0 } = {}) {
    const b = base(shape, w), patches = [];
    if (bands) for (let i = 0; i < 15; i++) { const u = 0.07 + i * 0.058, v = b.hw(u) * 0.86, j = (r() - 0.5) * 0.012; patches.push({ c: 'patch', p: [[u, -v], [u + 0.012 + j, 0], [u, v], [u + 0.017, v], [u + 0.03 + j, 0], [u + 0.017, -v]] }); }
    else if (along) for (const k of two ? [0.52] : [0.24, 0.52, 0.78]) for (const s of [1, -1]) {
      const p = [], q = [];
      for (let i = 0; i <= 10; i++) { const u = lerp(0.05, 0.94, i / 10), h = b.hw(u), t = (two ? 0.2 : 0.075) * Math.sin(Math.PI * i / 10); p.push([u, s * h * (k + t)]); q.unshift([u, s * h * (k - t)]); }
      patches.push({ c: 'patch', p: p.concat(q) });
    }
    else for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
      const u = 0.05 + i * 0.09, e = Math.min(0.96, u + 0.13), v = b.hw(e) * 0.88, t = thin ? 0.008 : 0.02;
      patches.push({ c: 'patch', p: [[u, s * 0.015], [lerp(u, e, 0.6) - t, s * v * 0.6], [e, s * v], [lerp(u, e, 0.6) + t, s * v * 0.55], [u + t, s * 0.015]] });
      if (thin) patches.push({ c: 'patch', p: [[u + 0.022, s * 0.015], [lerp(u, e, 0.6) + 0.014, s * v * 0.6], [e + 0.02, s * v * 0.96], [lerp(u, e, 0.6) + 0.03, s * v * 0.55], [u + 0.03, s * 0.015]] });
    }
    return { out: b.out, holes: [], mid: bands ? null : [[0, 0], [0.96, 0]], veins: [], patches };
  },
  maranta(r) {
    const b = base('ellipse', 1.2), patches = [];
    const mid = []; for (let i = 0; i <= 8; i++) { const u = lerp(0.06, 0.9, i / 8); mid.push([u, b.hw(u) * (i % 2 ? 0.16 : 0.3)]); }
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const u = 0.13 + i * 0.12, v = b.hw(u + 0.05); patches.push({ c: 'patch', p: [[u, s * v * 0.36], [u + 0.045, s * v * 0.74], [u + 0.1, s * v * 0.78], [u + 0.075, s * v * 0.36]] }); }
    patches.push({ c: 'patch2', p: close([[0.03, 0], ...mid, [0.94, 0]]) });
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], bold: 1.8, veins: laterals(b.hw, 7, { fwd: 0.12, reach: 0.95 }), patches };
  },
  // Macchie irregolari a settori; `warm` scalda alcune foglie, come nel croton.
  macchie(r, { shape = 'lance', w = 1, warm = 0 } = {}) {
    const b = base(shape, w), patches = [], hot = warm ? r() : 0;
    if (hot > 0.55) patches.push({ c: 'patch', p: b.out[0].map(([u, v]) => [u, v * 1.02]) });
    for (let i = 0; i < 12; i++) { const s = r() < 0.5 ? 1 : -1, u = r() * 0.75, e = u + 0.1 + r() * 0.12, v = b.hw(e), t = 0.012 + r() * 0.035; patches.push({ c: hot > 0.55 ? 'patch2' : r() < 0.65 ? (warm ? 'patch2' : 'patch') : (warm ? 'patch' : 'patch2'), p: [[u, 0], [lerp(u, e, 0.6) - t, s * v * 0.6], [e, s * v], [e + t, s * v * 0.9], [u + t * 2, 0]] }); }
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], bold: warm ? 1.7 : 1.1, veins: laterals(b.hw, warm ? 8 : 0 || 2), patches };
  },
  cervo() { // fronda biforcuta del platicerio
    const h = [[0, 0.02], [0.2, 0.05], [0.42, 0.13], [0.62, 0.3], [0.86, 0.42], [0.8, 0.28], [0.96, 0.25], [0.7, 0.14], [0.62, 0.05], [0.8, 0.07], [1, 0.12], [0.88, 0.02], [0.84, 0]];
    return { out: [chaikin(close(h), 2)], holes: [], mid: [[0, 0], [0.62, 0]], patches: [], veins: [1, -1].map((s) => [[0.4, 0], [0.62, s * 0.2], [0.82, s * 0.36]]) };
  },
  segmento() {
    const h = [[0, 0.1], [0.2, 0.24], [0.32, 0.2], [0.5, 0.28], [0.62, 0.23], [0.84, 0.34], [0.98, 0.2], [0.94, 0]];
    return { out: [close(h)], holes: [], mid: [[0, 0], [0.95, 0]], veins: [], patches: [] };
  },
  pala(r) { // articolo di opunzia, con i ciuffi di glochidi
    const b = base('round', 0.78), patches = [];
    for (let i = 0; i < 6; i++) for (let k = -3; k <= 3; k++) { const u = 0.12 + i * 0.15 + (k % 2 ? 0.07 : 0), v = k * 0.1; if (Math.abs(v) < b.hw(u) * 0.86) patches.push({ c: 'patch', p: blob(r, u, v, 0.016, 0.016, 6, 0) }); }
    return { out: b.out, holes: [], mid: null, veins: [], patches };
  },
  oxalis() {
    const t = [[0, 0], [0.62, 0.52], [0.8, 0.44], [0.76, 0]], out = [], patches = [], veins = [];
    for (const a of [0, 2.09, -2.09]) { const q = (p) => rot(p, a).map(([u, v]) => [u * 0.62 + 0.42, v * 0.62]); out.push(q(close(t))); patches.push({ c: 'patch', p: q(close([[0.08, 0], [0.4, 0.26], [0.46, 0]])) }); veins.push(q([[0, 0], [0.74, 0]])); }
    return { out, holes: [], mid: null, veins, patches };
  },
  fiore(r, { n = 5, w = 0.42, eye = 0.12 } = {}) {
    const out = [], veins = [];
    const h = catmull([[0.04, 0], [0.4, w * 0.72], [0.82, w], [1, w * 0.45], [0.98, 0]], 4);
    const q = (p, a) => rot(p, a).map(([u, v]) => [u * 0.5 + 0.5, v * 0.5]);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (n === 2 ? Math.PI / 2 : 0); out.push(q(close(h), a)); veins.push(q([[0.1, 0], [0.62, 0]], a)); }
    const disc = (k) => { const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; p.push([0.5 + Math.cos(a) * k, Math.sin(a) * k]); } return p; };
    return { out, holes: [], mid: null, veins, patches: [{ c: 'patch', p: disc(eye) }, { c: 'patch2', p: disc(eye * 0.45) }] };
  },
  fiore2: (r) => make.fiore(r, { n: 2, w: 0.85, eye: 0.13 }),
  fiore4: (r) => make.fiore(r, { n: 4, w: 0.55, eye: 0.1 }),
  fiore5: (r) => make.fiore(r, { n: 5, w: 0.5, eye: 0.12 }),
  fiore6: (r) => make.fiore(r, { n: 6, w: 0.36, eye: 0.1 }),
  ciclamino() { // petali rivolti all'indietro
    const p = catmull([[0.12, 0], [0.4, 0.13], [0.8, 0.15], [1, 0]], 4), out = [], veins = [];
    for (const a of [-0.85, -0.42, 0, 0.42, 0.85]) { out.push(rot(close(p), a)); veins.push(rot([[0.2, 0], [0.8, 0]], a)); }
    return { out, holes: [], mid: null, veins, patches: [{ c: 'patch', p: blob(() => 0.6, 0.13, 0, 0.09, 0.12, 8, 0) }] };
  },
  spataRossa() {
    const b = base('heart', 1);
    return { out: b.out, holes: [], mid: null, veins: laterals(b.hw, 4, { basal: 1 }), patches: [{ c: 'patch', p: close([[0, 0], [0.04, 0.045], [0.45, 0.035], [0.54, 0]]) }] };
  },
  pothos(r) {
    const b = base('pothos');
    const patches = [];
    for (let i = 0; i < 11; i++) {
      const s = r() < 0.5 ? 1 : -1, u = r() * 0.62 - 0.06, L = 0.12 + r() * 0.25, w = 0.012 + r() * 0.035, v = r() * 0.1;
      patches.push({ c: r() < 0.72 ? 'patch' : 'patch2', p: [[u, s * v], [u + L * 0.35 + w, s * (v + L * 0.55)], [u + L * 0.65, s * (v + L)], [u + L * 0.35 - w, s * (v + L * 0.6)]] });
    }
    return { out: b.out, holes: [], mid: [[0, 0], [0.95, 0]], veins: laterals(b.hw, 5, { reach: 0.8 }), patches };
  },
  dieffenbachia(r) {
    const b = base('oblong', 1.1);
    const e = [];
    const side = (s) => {
      const p = [];
      for (let i = 0; i <= 9; i++) {
        const u = lerp(0.07, 0.88, i / 9), w = b.hw(u);
        p.push([u - 0.02, s * w * (0.38 + r() * 0.12)], [u + 0.045, s * w * (0.66 + r() * 0.16)]);
      }
      return p;
    };
    e.push({ c: 'patch', p: [[0.03, 0], ...side(1), [0.95, 0], ...side(-1).reverse()] });
    for (let i = 0; i < 34; i++) {
      const u = 0.1 + r() * 0.75, w = b.hw(u), v = (r() < 0.5 ? 1 : -1) * w * (0.35 + r() * 0.5), q = 0.005 + r() * 0.012;
      e.push({ c: r() < 0.55 ? 'base' : 'patch', p: blob(r, u, v, q * 1.8, q, 5, 0.7) });
    }
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], veins: laterals(b.hw, 9, { fwd: 0.14, to: 0.84 }), patches: e };
  },
  clarinervium(r) {
    const b = base('wideheart', 1.02);
    const v = laterals(b.hw, 5, { from: 0.1, to: 0.72, fwd: 0.2, reach: 0.84, basal: 2 });
    const net = [];
    for (let i = 0; i < v.length - 2; i++) {
      const a = v[i], c = v[i + 2];
      if (i < 8) net.push([a[1], [lerp(a[2][0], c[1][0], 0.5), lerp(a[2][1], c[1][1], 0.5)], c[2]]);
    }
    return { out: b.out, holes: [], mid: [[0.01, 0], [0.96, 0]], veins: v, net, bold: 2.6, patches: [] };
  },
  dracaena(r, { w = 1 } = {}) {
    const b = base('strap', w, 4);
    const band = (k) => close(b.half.map(([u, v]) => [Math.min(u, 0.95), v * k]));
    const line = (k) => b.half.slice(0, -2).map(([u, v]) => [u, v * k]);
    return { out: b.out, holes: [], mid: null, veins: [], patches: [{ c: 'patch', p: band(0.52) }],
      lines: [{ c: 'patch2', w: 0.9, p: line(0.55) }, { c: 'patch2', w: 0.9, p: mirror(line(0.55)) }] };
  },
  strap(r, { w = 1, centre = false, shape = 'strap' } = {}) {
    const b = base(shape, w, 4);
    return { out: b.out, holes: [], mid: centre ? null : [[0, 0], [0.96, 0]], veins: [],
      patches: centre ? [{ c: 'patch', p: close(b.half.map(([u, v]) => [Math.min(u, 0.97), v * 0.45])) }] : [] };
  },
  sword(r) {
    const b = base('sword', 1, 5), patches = [];
    const e = close(b.half.map(([u, v]) => [Math.min(u, 0.97), v * 0.72]));
    for (let i = 0; i < 15; i++) {
      const u = 0.05 + i * 0.06, z = () => (r() - 0.5) * 0.03;
      patches.push({ c: 'patch2', p: [[u + z(), -0.06], [u + z() + 0.02, 0], [u + z(), 0.06], [u + 0.022, 0.06], [u + 0.04 + z() * 0.4, 0], [u + 0.022, -0.06]] });
    }
    return { out: b.out, holes: [], mid: null, veins: [], edge: 'patch', patches, inner: e };
  },
  aloe(r) {
    const b = base('aloe', 1, 4), patches = [];
    for (let i = 0; i < 10; i++) { const u = 0.08 + r() * 0.7; patches.push({ c: 'patch', p: blob(r, u, (r() - 0.5) * 0.14 * (1 - u), 0.016, 0.006, 5, 0) }); }
    const teeth = [];
    for (let i = 0; i < 11; i++) { const u = 0.08 + i * 0.075, v = b.hw(u); for (const s of [1, -1]) teeth.push({ c: 'patch2', w: 1, p: [[u, s * v * 0.95], [u + 0.02, s * (v + 0.014)]] }); }
    return { out: b.out, holes: [], mid: null, veins: [], patches, lines: teeth };
  },
  simple(r, { shape = 'ellipse', w = 1, veins = 7, fwd = 0.14, basal = 0, bold = 1 } = {}) {
    const b = base(shape, w);
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], bold, veins: veins ? laterals(b.hw, veins, { fwd, basal }) : [], patches: [] };
  },
  calathea(r) {
    const b = base('ellipse', 1.12), patches = [];
    for (let i = 0; i < 8; i++) for (const s of [1, -1]) {
      const u = 0.1 + i * 0.095, v = b.hw(u + 0.1) * (i % 2 ? 0.72 : 0.86);
      patches.push({ c: 'patch', p: [[u, s * 0.012], [u + 0.045, s * v * 0.55], [u + 0.11, s * v], [u + 0.075, s * v * 0.5], [u + 0.045, s * 0.012]] });
    }
    return { out: b.out, holes: [], mid: [[0, 0], [0.96, 0]], veins: [], patches };
  },
  begonia(r) {
    const half = catmull([[0, 0], [-0.14, 0.1], [-0.16, 0.24], [0.05, 0.33], [0.4, 0.25], [0.75, 0.1], [1, 0]]);
    const half2 = catmull([[0, 0], [-0.03, 0.06], [0.05, 0.16], [0.35, 0.19], [0.72, 0.1], [1, 0]]);
    const patches = [];
    for (let i = 0; i < 24; i++) { const q = 0.01 + r() * 0.013; patches.push({ c: 'patch', p: blob(r, r() * 0.95 - 0.1, r() * 0.45 - 0.17, q, q, 7, 0) }); }
    return { out: [half.concat(mirror(half2).reverse().slice(1, -1))], holes: [], mid: [[0, 0], [0.96, 0]], veins: laterals(halfWidth(half2), 4), patches };
  },
  ivy() {
    const h = [[0, 0], [-0.12, 0.12], [-0.16, 0.34], [0.12, 0.3], [0.3, 0.52], [0.42, 0.24], [0.66, 0.17], [1, 0]];
    return { out: [chaikin(close(h), 1)], holes: [], mid: [[0, 0], [0.92, 0]], patches: [],
      veins: [1, -1].flatMap((s) => [[[0, 0], [0.27, s * 0.44]], [[0, 0], [-0.12, s * 0.28]]]) };
  },
  palmateRound() {
    const n = 7, out = [], veins = [], patches = [];
    const h = catmull([[0.1, 0], [0.3, 0.07], [0.62, 0.13], [0.88, 0.07], [1, 0]], 3);
    for (let i = 0; i < n; i++) {
      const a = lerp(-2.35, 2.35, i / (n - 1)), k = 1 - Math.abs(a) * 0.14;
      const q = (p) => rot(p.map(([u, v]) => [u * k, v * k]), a);
      out.push(q(close(h))); veins.push(q([[0, 0], [0.92, 0]])); patches.push({ c: 'shade', p: q(mirror(h)) });
    }
    return { out, veins, patches, holes: [], mid: null };
  },
  canapa(r, { n = 7, w = 0.075, teeth = 7, vari = 0 } = {}) {
    const a = [], l = [], m = (n - 1) / 2;
    for (let i = -m; i <= m; i++) { const k = Math.abs(i) / (m || 1); a.push(Math.sign(i) * Math.pow(k, 0.92) * 2.05); l.push(1 - k * 0.62 + (k > 0 && k < 0.5 ? 0.04 : 0)); }
    const b = palmate(a, l, w, teeth);
    if (vari) for (let i = 0; i < n; i++) if (r() < 0.55) { const s = r() * 0.4, e = s + 0.25 + r() * 0.4; b.patches.push({ c: 'patch', p: rot([[s * l[i], 0], [s * l[i], 0.16], [e * l[i], 0.16], [e * l[i], 0]], a[i]) }); }
    return b;
  },
  anatra() { // Ducksfoot: foglioline fuse in una membrana
    const h = [[0, 0], [-0.13, 0.1], [-0.12, 0.3], [0.08, 0.27], [0.2, 0.52], [0.36, 0.3], [0.62, 0.4], [0.62, 0.17], [1, 0]];
    return { out: [chaikin(close(h), 1)], holes: [], mid: [[0, 0], [0.94, 0]], patches: [],
      veins: [1, -1].flatMap((s) => [[[0, 0], [0.57, s * 0.36]], [[0, 0], [0.19, s * 0.46]], [[0, 0], [-0.09, s * 0.25]]]) };
  },
  felce() { // Freakshow: foglia doppiamente divisa, simile a una felce
    const out = [], veins = [];
    for (const a of [-1.25, -0.62, 0, 0.62, 1.25]) {
      const L = 1 - Math.abs(a) * 0.3, p = [[0, 0.012]];
      for (let i = 0; i < 9; i++) { const u = L * (0.12 + i * 0.095), w = 0.1 * L * Math.sin(Math.PI * (0.18 + i * 0.09)); p.push([u, 0.014], [u + 0.05, w], [u + 0.045, 0.014]); }
      p.push([L, 0]);
      out.push(rot(p.concat(mirror(p).reverse().slice(1)), a)); veins.push(rot([[0, 0], [L * 0.94, 0]], a));
    }
    return { out, veins, holes: [], mid: null, patches: [] };
  },
  trifoglio() { // ABC: tre foglioline piccole e lucide
    const h = catmull([[0.02, 0], [0.2, 0.13], [0.55, 0.2], [0.85, 0.11], [1, 0]], 3), out = [], veins = [], patches = [];
    for (const [a, k] of [[-1, 0.78], [0, 1], [1, 0.78]]) {
      const q = (p) => rot(p.map(([u, v]) => [u * k, v * k]), a);
      out.push(q(close(h))); veins.push(q([[0, 0], [0.9, 0]])); patches.push({ c: 'shade', p: q(mirror(h)) });
    }
    return { out, veins, patches, holes: [], mid: null };
  },
  cima(r) { // infiorescenza della canapa
    const h = [[0, 0.05]];
    for (let i = 0; i < 9; i++) { const u = 0.05 + i * 0.1, w = 0.2 * Math.sin(Math.PI * (0.25 + 0.7 * u)); h.push([u, w * 0.86], [u + 0.05, w * 1.12]); }
    h.push([1, 0]);
    const patches = [], lines = [];
    for (let i = 0; i < 26; i++) patches.push({ c: r() < 0.5 ? 'patch2' : 'shade', p: blob(r, r() * 0.9, (r() - 0.5) * 0.34, 0.05, 0.026, 6, 0.6) });
    for (let i = 0; i < 20; i++) { const u = r() * 0.95, s = r() < 0.5 ? 1 : -1, v = s * r() * 0.17; lines.push({ c: 'patch', w: 1, p: [[u, v], [u + 0.03, v + s * 0.03], [u + 0.07, v + s * 0.03]] }); }
    return { out: [chaikin(close(h), 1)], holes: [], mid: null, veins: [], patches, lines };
  },
  spata() {
    const b = base('ellipse', 1.05);
    return { out: b.out, holes: [], mid: null, veins: [[[0.02, 0], [0.95, 0]]], patches: [{ c: 'patch', p: close(catmull([[0.04, 0], [0.1, 0.045], [0.45, 0.045], [0.54, 0]], 3)) }] };
  },
  orchidea() {
    const pet = (k, w, a) => rot(close(catmull([[0, 0], [0.25, w * 0.75], [0.62, w], [0.92, w * 0.6], [1, 0]], 4).map(([u, v]) => [u * k, v * k])), a);
    const s = (p) => p.map(([u, v]) => [u * 0.5 + 0.5, v * 0.5]);
    const lip = blob(() => 0.6, 0.42, 0, 0.09, 0.09, 8, 0);
    return { out: [pet(1, 0.3, 0), pet(0.95, 0.27, 2.45), pet(0.95, 0.27, -2.45), pet(1.02, 0.5, 1.22), pet(1.02, 0.5, -1.22)].map(s), holes: [], mid: null, veins: [], patches: [{ c: 'patch', p: lip }, { c: 'patch2', p: blob(() => 0.6, 0.49, 0, 0.035, 0.035, 7, 0) }] };
  },
  strelitzia() {
    const p = (a, l, w) => rot(close([[0, 0], [l * 0.4, w], [l, 0]]), a);
    return { out: [p(0, 1, 0.09)], holes: [], mid: null, veins: [], patches: [], also: [{ c: 'patch', p: p(-0.95, 0.75, 0.09) }, { c: 'patch', p: p(-1.35, 0.7, 0.08) }, { c: 'patch', p: p(-0.6, 0.72, 0.08) }, { c: 'patch2', p: p(-0.35, 0.6, 0.035) }] };
  },
  perla() {
    const c = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; c.push([0.5 + Math.cos(a) * 0.5, Math.sin(a) * 0.48]); }
    return { out: [c], holes: [], mid: null, veins: [], patches: [{ c: 'patch', p: c.map(([u, v]) => [0.62 + (u - 0.5) * 0.35, v * 0.35 - 0.12]) }] };
  },
};

export function makeBlade(spec, seed) {
  const [name, opt] = Array.isArray(spec) ? spec : [spec, {}];
  const b = make[name](rng(seed), opt || {});
  // Metà in ombra: il lato della foglia opposto alla luce.
  if (b.mid && !b.noshade) {
    const o = b.out[0], cut = o.filter(([, v]) => v <= 0);
    b.shadeHalf = [[-0.02, 0], ...cut.sort((p, q) => 0), [1, 0]];
  }
  return b;
}
