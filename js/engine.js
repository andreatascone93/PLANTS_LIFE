// Motore delle piante: un solo script anima tutte le specie.
// buildRig() crea lo scheletro (steli + foglie), poseRig() lo piega secondo lo stato
// di cura, drawRig() lo dipinge nello stile scelto.
import { makeBlade, rng } from './blades.js';

const PI = Math.PI, UP = -PI / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/* ---------- colore ---------- */
const memo = new Map();
const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a, b, t) {
  t = Math.round(clamp(t) * 24) / 24;
  if (!t) return a;
  const key = a + b + t;
  let v = memo.get(key);
  if (!v) {
    const A = parse(a), B = parse(b);
    v = '#' + A.map((x, i) => Math.round(lerp(x, B[i], t)).toString(16).padStart(2, '0')).join('');
    memo.set(key, v);
  }
  return v;
}

/* ---------- scheletro ---------- */
// Cammina lungo una curva; grav la tira verso il basso, side dice da che parte cade.
function spine(x, y, h, len, bend, grav, side, n) {
  const p = [[x, y, h]];
  const ds = len / n;
  for (let i = 1; i <= n; i++) {
    const s = i / n;
    let a = h + bend * s;
    let d = PI / 2 - a;
    if (side > 0) { while (d < -2.2) d += 2 * PI; while (d > 2 * PI - 2.2) d -= 2 * PI; }
    else { while (d > 2.2) d -= 2 * PI; while (d < -2 * PI + 2.2) d += 2 * PI; }
    a += d * clamp(grav * s, 0, 0.93);
    x += Math.cos(a) * ds; y += Math.sin(a) * ds;
    p.push([x, y, a]);
  }
  return p;
}
function at(sp, s) {
  const f = clamp(s) * (sp.length - 1), i = Math.min(sp.length - 2, Math.floor(f)), t = f - i;
  return [lerp(sp[i][0], sp[i + 1][0], t), lerp(sp[i][1], sp[i + 1][1], t), sp[i + 1][2]];
}

const HABITS = {
  // Cespo: ogni foglia ha il suo picciolo che parte dal terreno.
  clump(o, r, add) {
    const n = o.n;
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0.25;
      const g = f + (r() - 0.5) * 0.25, side = g >= 0 ? 1 : -1, k = Math.abs(g);
      add.leaf({ x: g * (o.base || 7), a: UP + g * (o.spread || 1), pet: lerp(o.pet[1], o.pet[0], clamp(k * 0.9 + r() * 0.15)),
        len: lerp(o.len[1], o.len[0], clamp(k * 0.6 + r() * 0.35)), ba: side * lerp(o.ba?.[0] ?? 0.55, o.ba?.[1] ?? 0.95, clamp(k + (r() - 0.5) * 0.4)),
        side, z: k + r() * 0.3 - 0.45, blade: o.blade, tone: (i % 3 - 1) * 0.16, tilt: 0.72 + r() * 0.28, pg: o.pg ?? 0.12, bg: o.bg ?? 0.16, pw: o.pw || 2.6 });
    }
    // Foglie centrali rivolte verso chi guarda: riempiono il cuore del cespo.
    for (let i = 0; i < Math.round(n * (o.heart ?? 0)); i++) {
      const side = i % 2 ? 1 : -1;
      add.leaf({ x: side * 2, a: UP + side * (0.1 + i * 0.13), pet: lerp(o.pet[0] * 1.15, o.pet[0] * 0.55, i / 3), len: lerp(o.len[1], o.len[0], i / 2) * 0.92, ba: side * (1.75 - i * 0.12), side, z: 0.42 + i * 0.35, blade: o.blade, tone: i % 2 ? -0.05 : 0.2, tilt: 0.95, pg: 0.05, bg: 0.1, pw: o.pw || 2.6 });
    }
    (o.flowers || []).forEach((q, i) => add.leaf({ x: q.x || 0, a: UP + q.a, pet: q.pet, len: q.len, ba: q.ba, side: Math.sign(q.a) || 1, z: q.z ?? 0.05 * i, blade: q.blade, pal: q.pal, tilt: 1, pg: 0.05, bg: 0, pw: 1.8, bloom: 1 }));
  },
  // Rosetta di nastri, a terra o in cima a un fusto.
  rosette(o, r, add) {
    const canes = o.canes || [0];
    canes.forEach((H, c) => {
      const cx = (c - (canes.length - 1) / 2) * 13;
      const st = H ? add.stem({ x: cx, h: UP + (c - (canes.length - 1) / 2) * 0.09, len: H, w: o.cw || 8, w1: (o.cw || 8) * 0.8, kind: 'cane', flex: 0.12 }) : null;
      const n = Math.round(o.n / canes.length);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), side = i % 2 ? 1 : -1;
        const a = lerp(o.open || 1.75, 0.06, Math.pow(t, 0.85)) * side + (r() - 0.5) * 0.16;
        add.leaf({ stem: st, s: H ? lerp(0.62, 1, t) : 0, x: H ? 0 : side * lerp(o.base || 5, 1, t), y: H ? 0 : 1, a: UP + a, abs: 1, pet: 0,
          len: lerp(o.len[0], o.len[1], 0.35 + 0.65 * Math.sin(PI * (0.2 + 0.62 * t)) - r() * 0.15), ba: 0, side, z: r() * 1.4 - 0.7 + (0.5 - t) * 0.4, blade: o.blade,
          tilt: 0.7 + r() * 0.3, bg: (o.bg ?? 0.55) * (0.7 + r() * 0.5), stiff: o.stiff, pw: 0 });
      }
    });
    (o.flowers || []).forEach((q) => add.leaf({ a: UP + q.a, pet: q.pet, len: q.len, ba: q.ba, side: Math.sign(q.a) || 1, z: 0.3, blade: q.blade, pal: q.pal, tilt: 1, pg: 0.1, bg: 0, pw: 1.6, bloom: 1 }));
  },
  // Fusto eretto con foglie alterne.
  upright(o, r, add) {
    (o.stems || [0]).forEach((lean, c) => {
      const L = o.h * (1 - c * 0.17);
      const st = add.stem({ x: lean * 26, h: UP + lean, len: L, w: o.sw || 5, w1: (o.sw || 5) * 0.65, kind: o.kind || 'stem', flex: o.flex ?? 0.2, bend: -lean * 0.35 });
      const n = Math.round(o.n * (1 - c * 0.2));
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), side = (i + c) % 2 ? 1 : -1;
        add.leaf({ stem: st, s: lerp(o.from ?? 0.2, 1, t), a: side * lerp(o.a?.[0] ?? 1.15, o.a?.[1] ?? 0.4, t) + (r() - 0.5) * 0.25, pet: lerp(o.pet[0], o.pet[1], 1 - t), len: lerp(o.len[0], o.len[1], Math.sin(PI * (0.25 + 0.55 * (1 - t)))),
          ba: side * (o.ba ?? 0.35) * (0.7 + r() * 0.6), side, z: (i % 3 === 0 ? 0.35 : -0.15) + r() * 0.4 + (1 - t) * 0.1, blade: o.blade, tilt: 0.68 + r() * 0.32, pg: 0.1, bg: o.bg ?? 0.2, pw: o.pw || 2.2 });
      }
      const deco = o.blooms || o.fruits;
      if (deco) for (let i = 0; i < Math.ceil(deco.n / (o.stems || [0]).length); i++) {
        const side = (i + c) % 2 ? 1 : -1;
        if (o.fruits) add.leaf({ stem: st, s: 0.55 + r() * 0.38, a: side * (1.3 + r() * 0.4), pet: 13 + r() * 10, len: deco.len, ba: side * 0.9, side, z: 0.9 + i * 0.01, blade: ['simple', { shape: 'ellipse', w: 1.5, veins: 0 }], pal: deco.pal, tilt: 1, pg: 0.5, bg: 0, pw: 1.1, bloom: 1 });
        else add.leaf({ stem: st, s: 0.72 + r() * 0.28, a: side * (0.25 + r() * 0.8), pet: 9 + r() * 9, len: deco.len, ba: 0, side, z: 0.9 + i * 0.01, blade: deco.blade, pal: deco.pal, tilt: 1, pg: 0.05, bg: 0, pw: 1.2, bloom: 1 });
      }
    });
  },
  // Pale di opunzia: ogni articolo nasce dalla cima di un altro.
  pale(o, r, add) {
    const pad = (parent, s, h, L, z) => { const st = add.stem({ parent, s, x: 0, y: 3, h, len: L * 0.93, w: 3, w1: 3, kind: 'nodo', flex: 0.12, z: -0.4 }); add.leaf({ stem: st, s: 0, a: 0, pet: 0, len: L, ba: 0, side: h < 0 && parent != null ? -1 : 1, z, blade: o.blade, tilt: 0.98, bg: 0, stiff: 0.25, pw: 0 }); return st; };
    const a = pad(null, 0, UP + 0.03, o.len * 1.15, 0.1), b = pad(a, 0.98, -0.5, o.len, 0), c = pad(a, 0.95, 0.62, o.len * 0.92, 0.2);
    pad(b, 0.98, 0.3, o.len * 0.7, 0.05); pad(b, 0.8, -0.85, o.len * 0.6, 0.06); pad(c, 0.98, -0.2, o.len * 0.62, 0.25);
  },
  // Rampicante su palo di cocco.
  pole(o, r, add) {
    const st = add.stem({ x: 0, y: 6, h: UP, len: o.h + 14, w: 13, w1: 13, kind: 'coir', flex: 0, rigid: 1 });
    const vine = add.stem({ x: -7, h: UP, len: o.h, w: 2.6, w1: 1.8, kind: 'vine', flex: 0, rigid: 1, wrap: 1 });
    for (let i = 0; i < o.n; i++) {
      const t = i / (o.n - 1), m = i % 3, side = m === 0 ? -1 : m === 1 ? 1 : (r() < 0.5 ? -1 : 1);
      add.leaf({ stem: vine, s: lerp(0.05, 1, t), a: side * (m === 2 ? 0.75 : 1.05) + (r() - 0.5) * 0.3, pet: lerp(18, 11, t) * (m === 2 ? 0.6 : 1), len: lerp(o.len[1], o.len[0], t) * (0.88 + r() * 0.24),
        ba: side * (m === 2 ? 1.45 : 0.95), side, z: m === 2 ? 0.8 : 0.15 + r() * 0.4, blade: o.blade, tilt: 0.75 + r() * 0.25, pg: 0.15, bg: 0.12, pw: 1.8 });
    }
    (o.tails || []).forEach(([a, L]) => HABITS._tail({ ...o, len: [o.len[0] * 0.72, o.len[0] * 0.95] }, r, add, a, L, 5));
  },
  _tail(o, r, add, a, L, n) {
    const side = Math.sign(a) || 1;
    const st = add.stem({ x: side * 16, h: UP + a, len: L, w: 2, w1: 1.2, kind: 'vine', flex: 0.1, g: 1.5, side, z: 1 });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.6) / n, s2 = i % 2 ? 1 : -1;
      add.leaf({ stem: st, s: t, a: s2 * 0.85 + (r() - 0.5) * 0.3, pet: 6, len: lerp(o.len[1], o.len[0], t), ba: -s2 * 0.3, side: s2, z: 1 + r() * 0.3, blade: o.blade, tilt: 0.75 + r() * 0.25, pg: 0.1, bg: 0.15, pw: 1.4 });
    }
  },
  trailing(o, r, add) {
    const n = o.vines;
    for (let i = 0; i < n; i++) {
      const f = (i / (n - 1)) * 2 - 1, side = f >= 0 ? 1 : -1;
      const L = lerp(o.L[0], o.L[1], r()), a = f * 1.15 + side * 0.25;
      const st = add.stem({ x: f * 24, h: UP + a, len: L, w: o.sw || 1.8, w1: 1, kind: 'vine', flex: 0.1, g: 1.7, side, z: 0.9 });
      for (let k = 0; k < o.n; k++) {
        const t = (k + 0.4) / o.n, s2 = k % 2 ? 1 : -1;
        add.leaf({ stem: st, s: t, a: s2 * (0.9 + r() * 0.3), pet: o.pet || 4, len: lerp(o.len[1], o.len[0], t) * (0.85 + r() * 0.3), ba: 0, side: s2, z: 1 + r() * 0.4, blade: o.blade, tilt: 0.8 + r() * 0.2, pg: 0.1, bg: 0.1, pw: 1, lite: o.lite });
      }
      if (o.tips && i % 2 === 0) add.leaf({ stem: st, s: 1, a: 0, pet: 2, len: o.tips.len, ba: 0, side, z: 1.5, blade: o.tips.blade, pal: o.tips.pal, tilt: 1, bg: 0, pw: 1, bloom: 1 });
      if (o.umbels && i % 2 === 0) for (let k = 0; k < 9; k++) add.leaf({ stem: st, s: 0.5, a: side * (0.3 + k * 0.24), pet: 9 + (k % 3) * 4, len: o.umbels.len, ba: 0, side, z: 1.5 + k * 0.01, blade: 'fiore5', pal: o.umbels.pal, tilt: 1, pg: 0, bg: 0, pw: 0.7, bloom: 1 });
    }
    if (o.crown) HABITS.clump({ n: o.crown, pet: [10, 24], len: o.len, spread: 1.2, base: 18, blade: o.blade, pw: 1.2 }, r, add);
  },
  // Fronde pennate: palma, felce, zamioculcas.
  fronds(o, r, add) {
    for (let i = 0; i < o.n; i++) {
      const f = (i / (o.n - 1)) * 2 - 1 + (r() - 0.5) * 0.18, side = f >= 0 ? 1 : -1, k = Math.abs(f);
      const z = k + r() * 0.4 - 0.5;
      const st = add.stem({ x: f * (o.base || 7), h: UP + f * o.spread, len: lerp(o.L[1], o.L[0], k * 0.7 + r() * 0.3), w: o.sw || 2.4, w1: o.sw1 || 0.8, kind: 'rachis', flex: o.flex ?? 0.5, g: (o.g ?? 0.4) * lerp(0.35, 1, clamp(k * 1.2)), side, z });
      const tone = (r() - 0.5) * 0.5 - (z < 0 ? 0.12 : -0.1);
      for (let j = 0; j < o.pairs; j++) {
        const t = lerp(o.from ?? 0.25, 0.99, j / (o.pairs - 1));
        const size = lerp(o.len[0], o.len[1], Math.sin(PI * clamp(0.18 + 0.72 * t)));
        for (const s of [1, -1]) add.leaf({ stem: st, s: t, a: s * lerp(o.a?.[0] ?? 1.05, o.a?.[1] ?? 0.55, t), pet: 0, len: size, ba: 0, side: s, z: z + 0.001 * j, blade: o.blade, tone, tilt: 0.85, bg: o.bg ?? 0.12, pw: 0, lite: o.lite });
      }
    }
  },
  cactus(o, r, add) {
    if (o.ball) { add.stem({ x: 0, y: 4, h: UP, len: o.h, w: 58, w1: 58, kind: 'palla', flex: 0 }); return; }
    const m = add.stem({ x: 0, y: 3, h: UP, len: o.h, w: 34, w1: 27, kind: 'cactus', flex: 0.07 });
    for (const [s, a, L] of o.arms || []) add.stem({ parent: m, s, h: a, len: L, w: 17, w1: 14, kind: 'cactus', flex: 0.1, bend: -a, z: -0.1 });
    add.leaf({ stem: m, s: 0.99, a: -0.35, pet: 0, len: 15, ba: 0, side: -1, z: 1, blade: 'orchidea', pal: { base: '#f0709a', patch: '#ffd35c', patch2: '#fff1b8', light: '#ff9dbb', vein: '#c94d77' }, tilt: 1, bg: 0, bloom: 1 });
  },
  orchid(o, r, add) {
    for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, k = 1 - i / 6; add.leaf({ x: side * 4, a: UP + side * (0.55 + k * 0.75), pet: 0, len: 46 - i * 3, ba: 0, side, z: k - 0.4, blade: o.blade, tilt: 0.85, bg: 0.45, pw: 0 }); }
    for (const [x, L, side] of [[2, 122, 1], [-3, 98, -1]]) {
      const st = add.stem({ x, h: UP - side * 0.12, len: L, w: 2.4, w1: 1.3, kind: 'rachis', flex: 0.35, g: 0.62, side, z: -0.1 });
      for (let i = 0; i < 6; i++) add.leaf({ stem: st, s: 0.5 + i * 0.098, a: (i % 2 ? 0.9 : -0.9), pet: 5, len: 25 - i * 1.6, ba: 0, side, z: 0.9 + i * 0.02, blade: 'orchidea', pal: o.flower, tilt: 1, bg: 0, pw: 1, bloom: 1 });
    }
  },
  // Canapa: fusto, rami opposti, foglie palmate e, in fioritura, le cime.
  hemp(o, r, add) {
    // Fasi: 0 germinazione, 1 piantina, 2 crescita, 3 prefioritura, 4 fioritura, 5 maturazione
    const phase = o.stage ?? 4, stage = phase > 1 ? 1 : 0, buds = phase > 2;
    const H = phase === 0 ? 17 : phase === 1 ? 32 : phase === 2 ? o.h * 0.72 : o.h, nodes = phase === 0 ? 0 : phase === 1 ? 3 : phase === 2 ? Math.max(4, o.nodes - 1) : o.nodes;
    const swell = { 3: 0.45, 4: 1, 5: 1.16 }[phase] || 0;
    const ripe = { 3: { patch: '#fbf6d8' }, 5: { patch: '#a8552a', dark: '#4b5b36' } }[phase];
    const budPal = { ...o.budPal, ...ripe };
    const main = add.stem({ h: UP, len: H, w: stage ? 4.6 : 2, w1: stage ? 2 : 1.3, kind: 'stem', flex: 0.2 });
    if (!stage) for (const side of [1, -1]) add.leaf({ stem: main, s: phase ? 0.3 : 0.97, a: side * 1.2, pet: 2, len: phase ? 10 : 13, ba: side * 0.15, side, z: 0.3, blade: ['simple', { shape: 'round', w: 0.75, veins: 0 }], tilt: 0.9, pg: 0.05, bg: 0.1, pw: 1.2 });
    if (!phase) for (const a of [0.35, -0.35]) add.leaf({ stem: main, s: 1, a, pet: 1, len: 8, ba: 0, side: Math.sign(a), z: 0.4, blade: ['canapa', { n: 1, w: 0.2, teeth: 4 }], tilt: 0.9, pw: 1 });
    const fan = (st, s, a, side, len, z) => add.leaf({ stem: st, s, a, pet: len * 0.42, len, ba: side * 0.35, side, z, blade: o.blade, old: phase === 5 ? 1 - s * 0.6 : 0, tilt: 0.8 + r() * 0.2, pg: 0.16, bg: 0.2, pw: 1.3 });
    for (let i = 0; i < nodes; i++) {
      const t = (i + 0.7) / nodes;
      for (const side of [1, -1]) {
        const len = lerp(o.len[1], o.len[0], t) * (stage ? 1 : 0.55) * (0.9 + r() * 0.2);
        fan(main, t, side * lerp(1.25, 0.75, t), side, len, r() * 0.9 - 0.45);
        if (stage && t < 0.86) {
          const bl = lerp(o.branch[1], o.branch[0], t);
          const b = add.stem({ parent: main, s: t, h: side * o.angle, len: bl, w: 2.4, w1: 1.3, kind: 'stem', flex: 0.3, bend: -side * 0.45, side, z: -0.3 });
          fan(b, 0.55, side * 0.8, side, len * 0.72, r() - 0.5);
          fan(b, 0.98, side * 0.5, side, len * 0.66, 0.2);
          fan(b, 0.98, -side * 0.6, -side, len * 0.6, 0.1);
          if (buds) add.leaf({ stem: b, s: 0.86, a: 0, pet: 0, len: 21 * o.bud * swell, ba: 0, side, z: 0.7, blade: 'cima', pal: budPal, tilt: 1, bg: 0, bloom: 1 });
        }
      }
    }
    if (phase) for (const a of [0.45, -0.5, 0.05]) fan(main, 1, a, Math.sign(a), o.len[0] * (stage ? 0.85 : 0.55), 0.3);
    if (buds) add.leaf({ stem: main, s: 0.82, a: 0, pet: 0, len: 46 * o.bud * swell, ba: 0, side: 1, z: 0.9, blade: 'cima', pal: budPal, tilt: 1, bg: 0, bloom: 1 });
  },
};

const POTS = [
  { base: '#c8663f', dark: '#97452a', light: '#e58a5e', deco: '#f4c9a0', type: 'liscio' },
  { base: '#e9ecd9', dark: '#b7c2a4', light: '#ffffff', deco: '#3f8a5b', type: 'foglie' },
  { base: '#e8b23f', dark: '#b8832a', light: '#f8d27a', deco: '#fff3cf', type: 'righe' },
  { base: '#2f6f73', dark: '#1c4b52', light: '#57a09c', deco: '#bfe5d3', type: 'archi' },
  { base: '#e98f86', dark: '#b8635f', light: '#fbb9ae', deco: '#fff0e6', type: 'punti' },
  { base: '#7d8fc4', dark: '#55659b', light: '#a9b8e2', deco: '#eef1ff', type: 'zigzag' },
];

function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

const SIZE_N = { S: 0.55, M: 0.8, L: 1, XL: 1.2 };
export function buildRig(species, { seed = species.id, size = 'L', pot = 0, stage } = {}) {
  const r = rng(hash(seed)), rig = { stems: [], leaves: [], pal: species.pal, pot: POTS[pot % POTS.length], sizeScale: { S: 0.7, M: 0.84, L: 0.96, XL: 1.05 }[size] || 1, hang: species.rig.habit === 'trailing' };
  const add = {
    stem(s) { rig.stems.push({ x: 0, y: 0, bend: 0, g: 0, side: 1, z: 0, ...s, ph: r() * 6 }); return rig.stems.length - 1; },
    leaf(l) { rig.leaves.push({ x: 0, y: 0, stem: null, s: 0, pg: 0, bg: 0, ...l, ph: r() * 6.28, hue: r(), var: 0.75 + r() * 0.5, b: makeBlade(l.blade, Math.floor(r() * 1e9)) }); },
  };
  const o = { ...species.rig };
  if (stage != null) o.stage = stage;
  if (o.n && ['clump', 'pole', 'rosette', 'upright', 'fronds'].includes(o.habit)) o.n = Math.max(3, Math.round(o.n * SIZE_N[size]));
  HABITS[o.habit](o, r, add);
  rig.leaves.sort((a, b) => a.z - b.z);
  // Ingombro a riposo e afflosciata, così la pianta sta sempre dentro il quadro.
  const B = [1e9, 1e9, -1e9, -1e9];
  for (const d of [0, 1]) {
    poseRig(rig, { droop: d, t: 0, sway: 0 });
    for (const s of rig.stems) for (const p of s.sp) grow(B, p[0], p[1], s.w / 2);
    for (const l of rig.leaves) {
      for (const p of l.sp) grow(B, p[0], p[1], 0);
      for (const poly of l.b.out) for (let i = 0; i < poly.length; i += 3) { const q = l.map(poly[i]); grow(B, q[0], q[1], 1); }
    }
  }
  grow(B, -34, 58, 0); grow(B, 34, 58, 0);
  rig.bounds = B;
  return rig;
}
function grow(B, x, y, p) { B[0] = Math.min(B[0], x - p); B[1] = Math.min(B[1], y - p); B[2] = Math.max(B[2], x + p); B[3] = Math.max(B[3], y + p); }

/* ---------- animazione ---------- */
// pose: droop 0..1 (sete), t secondi, sway ampiezza, lift 0..1 (rimbalzo di gioia), sleep
export function poseRig(rig, { droop = 0, t = 0, sway = 1, lift = 0, sleep = 0 }) {
  const amp = sway * (sleep ? 0.45 : 1), sp = sleep ? 0.55 : 1;
  for (const s of rig.stems) {
    let x = s.x, y = s.y, h = s.h;
    if (s.parent != null) { const q = at(rig.stems[s.parent].sp, s.s); x = q[0]; y = q[1]; h += q[2]; }
    const w = s.rigid ? 0 : Math.sin(t * 0.8 * sp + s.ph) * 0.02 * amp;
    s.sp = spine(x, y, h + w, s.len, s.bend + w * 2, s.g + droop * s.flex * 0.9 - lift * 0.05, s.side, s.kind === 'cactus' ? 8 : 10);
    if (s.wrap) s.sp.forEach((p, i) => { p[0] = Math.sin(i * 1.15) * 5.5; });
  }
  for (const l of rig.leaves) {
    const w = (Math.sin(t * 1.15 * sp + l.ph) * 0.035 + Math.sin(t * 0.47 * sp + l.ph * 2) * 0.025) * amp;
    const d = droop * l.var * (l.stiff ?? 1) * (l.bloom ? 0.7 : 1);
    let x = l.x, y = l.y, h = l.a;
    if (l.stem != null) { const q = at(rig.stems[l.stem].sp, l.s); x += q[0]; y += q[1]; if (!l.abs) h += q[2]; }
    h -= l.side * lift * 0.12;
    if (l.pet) {
      l.ps = spine(x, y, h + w * 0.5, l.pet, 0, l.pg + d * 0.72, l.side, 7);
      const e = l.ps[7]; x = e[0]; y = e[1]; h = e[2];
    } else l.ps = null;
    const bh = h + l.ba * (1 - d * 0.35) + w;
    l.sp = spine(x, y, bh, l.len, w * 0.8, l.bg + d * (l.pet ? 0.62 : 0.85), l.side, l.pet || l.lite ? 7 : 12);
    const fold = 1 - d * 0.42;
    l.map = mapper(l.sp, l.len, l.tilt * fold, (2 - l.tilt) * 0.86 * fold);
    l.d = d;
  }
}
function mapper(sp, len, kl, kr) {
  const n = sp.length - 1;
  return ([u, v]) => {
    const f = u * n, i = f < 0 ? 0 : f >= n ? n - 1 : Math.floor(f), t = f - i;
    const a = sp[i], b = sp[i + 1];
    const h = i + 1 < n && t > 0 ? lerp(b[2], sp[i + 2][2], t * 0.5) : b[2];
    const w = v * len * (v < 0 ? kl : kr);
    return [a[0] + (b[0] - a[0]) * t - Math.sin(h) * w, a[1] + (b[1] - a[1]) * t + Math.cos(h) * w];
  };
}

/* ---------- stili ---------- */
export const STYLES = {
  gouache: { name: 'Tempera', ink: null, shadow: 0.3, shade: 0.36, wash: 1, streak: 0.16 },
  erbario: { name: "Tavola d'erbario", ink: '#24352a', shadow: 0, shade: 0.2, wash: 0.8, paper: '#eef2df', hatch: 1 },
  fiaba: { name: 'Fiaba', ink: '#0f3b2c', inkW: 2.3, shadow: 0, shade: 0.2, wash: 1, face: 1, flat: 1 },
};

function poly(c, map, p, closed = true) {
  let q = map(p[0]);
  c.moveTo(q[0], q[1]);
  for (let i = 1; i < p.length; i++) { q = map(p[i]); c.lineTo(q[0], q[1]); }
  if (closed) c.closePath();
}
function line(c, pts) {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
}
function taper(c, sp, w0, w1) {
  const L = [], R = [];
  sp.forEach(([x, y, h], i) => {
    const w = lerp(w0, w1, i / (sp.length - 1)) / 2, a = sp[Math.min(i + 1, sp.length - 1)][2] * 0.5 + (i ? h : sp[1][2]) * 0.5;
    L.push([x + Math.sin(a) * w, y - Math.cos(a) * w]); R.push([x - Math.sin(a) * w, y + Math.cos(a) * w]);
  });
  line(c, L.concat(R.reverse())); c.closePath();
}

function drawLeaf(c, l, rig, st, pose) {
  const b = l.b, m = l.map, pal = l.pal ? { ...rig.pal, ...l.pal } : rig.pal, small = l.len * pose.scale < 24 || l.lite;
  const sick = clamp((pose.pale || 0) * (0.5 + l.hue) + (l.old || 0) * l.hue * 0.9) , dry = clamp(l.d * 0.55);
  const tone = (h) => mix(mix(h, '#e3cf52', sick * 0.72), '#a08a4e', dry * 0.62);
  const jitter = (l.hue - 0.5) * (l.lite ? 0.12 : 0.28) + (l.tone || 0) - (l.z < 0 ? 0.16 : 0);
  const baseC = tone(jitter < 0 ? mix(pal.base, pal.dark || '#0b3a29', -jitter * 1.6) : mix(pal.base, pal.light, jitter * 1.2));
  const role = (k) => k === 'base' ? baseC : tone(pal[k] || pal.light);
  const outline = () => { c.beginPath(); for (const p of b.out) poly(c, m, p); for (const p of b.holes) poly(c, m, p); };
  const dark = tone(pal.dark || '#0b3a29');

  if (l.ps) {
    const pc = tone(pal.stem || pal.light);
    c.beginPath(); taper(c, l.ps, l.pw * 1.25, l.pw * 0.8);
    c.fillStyle = l.z < 0 ? mix(pc, dark, 0.3) : pc; c.fill();
    if (st.ink) { c.strokeStyle = st.ink; c.lineWidth = (st.inkW || 0.7) * 0.7; c.stroke(); }
  }
  if (b.also) for (const q of b.also) { c.beginPath(); poly(c, m, q.p); c.fillStyle = role(q.c); c.fill(); if (st.ink) { c.strokeStyle = st.ink; c.lineWidth = (st.inkW || 0.7) * 0.6; c.stroke(); } }

  if (st.shadow && !small) {
    c.save(); c.translate(2.2, 4); outline(); c.fillStyle = `rgba(4,30,22,${st.shadow})`; c.fill('evenodd'); c.restore();
  }
  outline();
  if (b.mid === null && b.out.length > 1) { // foglia composta: parti sovrapposte
    if (st.paper) { c.fillStyle = st.paper; c.fill(); }
    c.globalAlpha = st.wash; c.fillStyle = baseC; c.fill(); c.globalAlpha = 1;
  } else {
    if (st.paper) { c.fillStyle = st.paper; c.fill('evenodd'); }
    c.globalAlpha = st.wash; c.fillStyle = baseC; c.fill('evenodd'); c.globalAlpha = 1;
  }

  if (!small) {
    c.save(); c.clip(b.out.length > 1 ? 'nonzero' : 'evenodd');
    if (b.edge) { c.fillStyle = role(b.edge); c.fill(); c.beginPath(); poly(c, m, b.inner); c.fillStyle = baseC; c.fill(); }
    // Pennellate larghe e chiare fra le nervature.
    if (st.streak && b.veins.length > 5 && !b.net) {
      c.strokeStyle = role('light'); c.globalAlpha = st.streak * 1.6; c.lineWidth = l.len * 0.05; c.lineCap = 'round'; c.beginPath();
      for (const v of b.veins) line(c, v.slice(1).map(([u, w]) => m([u + 0.045, w])));
      c.stroke(); c.globalAlpha = 1;
    }
    for (const p of b.patches) if (p.c !== 'shade') { c.beginPath(); poly(c, m, p.p); c.fillStyle = role(p.c); c.fill(); }
    c.fillStyle = dark; c.globalAlpha = st.shade;
    if (b.shadeHalf) { c.beginPath(); poly(c, m, b.shadeHalf); c.fill(); }
    for (const p of b.patches) if (p.c === 'shade') { c.beginPath(); poly(c, m, p.p); c.fill(); }
    c.globalAlpha = 1;
    if (pose.crisp) { // punte secche per aria troppo asciutta o freddo
      const q = 1 - 0.22 * pose.crisp; c.beginPath(); poly(c, m, [[q, -0.6], [q + 0.03, -0.2], [q - 0.02, 0], [q + 0.02, 0.25], [q, 0.6], [1.1, 0.6], [1.1, -0.6]]);
      c.fillStyle = '#8a5a33'; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1;
    }
    if (pose.dust) { c.fillStyle = '#d9d4c2'; c.globalAlpha = 0.34 * pose.dust; outline(); c.fill(); c.globalAlpha = 1; }
    if (st.hatch && b.shadeHalf) { // tratteggio a china sul lato in ombra
      c.strokeStyle = st.ink; c.globalAlpha = 0.3; c.lineWidth = 0.4; c.beginPath();
      for (let i = 0; i < 22; i++) { const u = 0.02 + i * 0.042; line(c, [m([u, -0.02]), m([u + 0.07, -0.17]), m([u + 0.11, -0.3])]); }
      c.stroke(); c.globalAlpha = 1;
    }
    if (st.flat && b.mid && !b.net) { c.beginPath(); poly(c, m, [[0.2, 0.1], [0.42, 0.2], [0.62, 0.13], [0.42, 0.14]]); c.fillStyle = '#ffffff'; c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1; }
    c.restore();
  } else if (!l.lite) {
    for (const p of b.patches) if (p.c !== 'shade' && b.patches.length < 12) { c.beginPath(); poly(c, m, p.p); c.fillStyle = role(p.c); c.fill(); }
  }
  // Nervature
  const vc = st.hatch && !b.net ? mix(st.ink, baseC, 0.25) : tone(pal.vein || pal.light);
  const W = Math.max(0.35, l.len * 0.0105) * (b.bold || 1);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = vc;
  if (!l.lite) {
    if (b.net) { c.globalAlpha = 0.65; c.lineWidth = W * 0.35; c.beginPath(); for (const v of b.net) line(c, v.map(m)); c.stroke(); c.globalAlpha = 1; }
    if (!(st.flat && small) && b.veins.length) { c.lineWidth = W * (b.net ? 0.85 : 0.62); c.globalAlpha = b.net ? 1 : 0.75; c.beginPath(); for (const v of b.veins) line(c, v.map(m)); c.stroke(); c.globalAlpha = 1; }
    if (b.mid) { c.beginPath(); const a = []; for (let i = 0; i <= 8; i++) a.push(m([lerp(b.mid[0][0], b.mid[1][0], i / 8), 0])); line(c, a); c.lineWidth = W * 1.5; c.stroke(); }
    for (const q of b.lines || []) { c.beginPath(); const a = []; for (let i = 0; i < q.p.length; i++) a.push(m(q.p[i])); line(c, a); c.strokeStyle = role(q.c); c.lineWidth = q.w; c.stroke(); }
  }
  if (st.ink) { outline(); c.strokeStyle = st.ink; c.lineWidth = b.out.length > 1 || l.lite ? 0.55 : st.inkW ? (small ? 1.1 : st.inkW) : (small ? 0.45 : 0.85); c.stroke(); }
  else if (!small) { outline(); c.strokeStyle = role('light'); c.globalAlpha = 0.75; c.lineWidth = 0.8; c.stroke(); c.globalAlpha = 1; }
}

function drawStem(c, s, rig, st, pose) {
  if (s.kind === 'nodo') return;
  const pal = rig.pal, col = { cane: '#a98d5f', coir: '#7a4f2e', vine: pal.stem || pal.light, cactus: pal.base }[s.kind] || pal.stem || pal.base;
  c.beginPath(); taper(c, s.sp, s.w, s.w1);
  c.fillStyle = col; c.fill();
  const [a, z] = [s.sp[0], s.sp[s.sp.length - 1]];
  if (s.kind === 'coir') {
    const r = rng(7), top = z[1], bot = a[1], w = s.w / 2;
    c.save(); c.clip();
    c.fillStyle = '#5b381f'; c.fillRect(1.5, top, w, bot - top);
    c.lineWidth = 0.7;
    for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * s.w, y = lerp(top, bot, r()); c.strokeStyle = r() < 0.5 ? '#a9764a' : '#472a17'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 7, y + 3 + r() * 5); c.stroke(); }
    c.strokeStyle = '#d8b98a'; c.lineWidth = 1; for (let y = top + 9; y < bot; y += 19) { c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y + 5); c.stroke(); }
    c.restore();
  } else if (s.kind === 'cane') {
    c.save(); c.clip(); c.strokeStyle = '#6e5836'; c.lineWidth = 0.9;
    for (let i = 1; i < 26; i++) { const [x, y] = at(s.sp, i / 26); c.beginPath(); c.moveTo(x - s.w, y + 1); c.quadraticCurveTo(x, y - 2, x + s.w, y + 1); c.stroke(); }
    c.fillStyle = 'rgba(50,34,14,.3)'; c.beginPath(); line(c, s.sp.map(([x, y]) => [x + s.w * 0.12, y]).concat(s.sp.map(([x, y]) => [x + s.w, y]).reverse())); c.fill(); c.restore();
  } else if (s.kind === 'palla') {
    const [x, y] = [a[0], a[1]], R = s.w / 2, Y = y - R * 0.86;
    const ball = () => { c.beginPath(); c.ellipse(x, Y, R, R * 0.98, 0, 0, 7); };
    c.beginPath(); c.ellipse(x, Y, R, R * 0.98, 0, 0, 7); c.fill();
    for (let i = -6; i <= 6; i++) { // costole e file di spine
      const k = Math.sin((i / 6) * 1.45);
      c.beginPath(); c.ellipse(x, Y, Math.abs(k) * R || 0.1, R * 0.97, 0, k < 0 ? PI / 2 : -PI / 2, k < 0 ? PI * 1.5 : PI / 2);
      c.strokeStyle = i % 2 ? pal.dark : pal.light; c.globalAlpha = 0.45; c.lineWidth = 1.7; c.stroke(); c.globalAlpha = 1;
      if (i % 2 === 0) for (let j = -4; j <= 4; j++) { const q = j / 5, X = x + k * R * Math.sqrt(1 - q * q), V = Y + q * R; c.strokeStyle = pal.vein; c.lineWidth = 0.8; c.beginPath(); for (const w of [-0.9, -0.3, 0.3, 0.9]) { c.moveTo(X, V); c.lineTo(X + Math.sin(w) * 5, V - Math.cos(w) * 5); } c.stroke(); }
    }
    c.fillStyle = '#fbeeb0'; c.beginPath(); c.ellipse(x, Y - R * 0.9, R * 0.34, R * 0.11, 0, 0, 7); c.fill();
    if (st.ink) { ball(); c.strokeStyle = st.ink; c.lineWidth = st.inkW || 0.8; c.stroke(); }
    return;
  } else if (s.kind === 'cactus') {
    c.beginPath(); c.arc(z[0], z[1], s.w1 / 2, 0, 7); c.fill();
    for (const k of [-0.32, -0.11, 0.11, 0.32]) {
      const q = s.sp.map(([x, y, h]) => [x - Math.sin(h) * s.w * k, y + Math.cos(h) * s.w * k]);
      c.beginPath(); line(c, q); c.strokeStyle = pal.dark; c.globalAlpha = 0.5; c.lineWidth = 1.6; c.stroke(); c.globalAlpha = 1;
      c.strokeStyle = '#fbf3cf'; c.lineWidth = 0.8;
      q.forEach(([x, y], i) => { if (i) { c.beginPath(); c.moveTo(x - 2.5, y - 1.5); c.lineTo(x + 2.5, y + 1.5); c.moveTo(x + 2.5, y - 1.5); c.lineTo(x - 2.5, y + 1.5); c.stroke(); } });
    }
    return;
  } else if (s.kind === 'stem' && s.w > 3 && !st.flat) {
    c.save(); c.clip(); c.fillStyle = pal.dark; c.globalAlpha = 0.3; c.beginPath(); line(c, s.sp.map(([x, y]) => [x + 0.4, y]).concat(s.sp.map(([x, y]) => [x + s.w, y]).reverse())); c.fill(); c.restore();
  }
  if (st.ink) { c.beginPath(); taper(c, s.sp, s.w, s.w1); c.strokeStyle = st.ink; c.lineWidth = (st.inkW || 0.8) * (s.w < 3 ? 0.5 : 0.9); c.stroke(); }
}

const lipY = 7, potH = 54;
function potPath(c) { c.beginPath(); c.moveTo(-28, lipY); c.lineTo(-21.5, potH - 3); c.quadraticCurveTo(-21, potH, -17.5, potH); c.lineTo(17.5, potH); c.quadraticCurveTo(21, potH, 21.5, potH - 3); c.lineTo(28, lipY); c.closePath(); }

function drawPotBack(c, rig, st, pose) {
  if (!rig.hang) {
    c.beginPath(); c.ellipse(4, potH + 1, 32, 5, 0, 0, 7); c.fillStyle = st.paper ? 'rgba(36,53,42,.13)' : 'rgba(3,28,20,.3)'; c.fill();
  } else {
    c.strokeStyle = st.ink || '#d8c79c'; c.lineWidth = 1.3; c.beginPath(); for (const x of [-29, 29]) { c.moveTo(x, -2); c.lineTo(0, rig.bounds[1] - 40); } c.stroke();
  }
  c.beginPath(); c.ellipse(0, 0, 31, 5.5, 0, 0, 7); c.fillStyle = rig.pot.dark; c.fill();
  c.beginPath(); c.ellipse(0, 0.8, 28, 4.3, 0, 0, 7); c.fillStyle = mix('#3b2517', '#a98560', pose.soil || 0); c.fill();
}
function drawPot(c, rig, st, pose) {
  const p = rig.pot;
  if (st.paper) { potPath(c); c.fillStyle = st.paper; c.fill(); }
  c.globalAlpha = st.wash;
  potPath(c); c.fillStyle = p.base; c.fill();
  c.save(); c.clip();
  c.strokeStyle = c.fillStyle = p.deco; c.lineWidth = 2;
  if (p.type === 'righe') for (const y of [25, 31, 37]) { c.fillRect(-30, y, 60, y === 31 ? 3 : 1.6); }
  if (p.type === 'archi') for (let x = -30; x < 30; x += 10) { c.beginPath(); c.arc(x + 5, 34, 5, PI, 0); c.stroke(); }
  if (p.type === 'zigzag') { c.beginPath(); for (let x = -30, i = 0; x <= 30; x += 6, i++) c.lineTo(x, i % 2 ? 28 : 36); c.stroke(); }
  if (p.type === 'punti') for (let y = 20, j = 0; y < 52; y += 8, j++) for (let x = -28 + (j % 2) * 5; x < 30; x += 10) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
  if (p.type === 'foglie') for (let x = -20; x <= 20; x += 10) for (const s of [1, -1]) { c.beginPath(); c.ellipse(x + s * 2.6, 32 - 2, 1.7, 5.5, s * 0.6, 0, 7); c.fill(); }
  c.globalAlpha = st.flat ? 0.45 : 0.6; c.fillStyle = p.dark; c.beginPath(); c.moveTo(9, 0); c.quadraticCurveTo(12, 30, 6, 60); c.lineTo(40, 60); c.lineTo(40, 0); c.fill();
  c.globalAlpha = 0.5; c.fillStyle = p.light; c.beginPath(); c.moveTo(-22, 14); c.lineTo(-18, 14); c.lineTo(-15, 46); c.lineTo(-17.5, 46); c.fill();
  c.restore(); c.globalAlpha = 1;
  const inkW = st.ink ? st.inkW || 0.9 : 0;
  if (inkW) { potPath(c); c.strokeStyle = st.ink; c.lineWidth = inkW; c.stroke(); }
  // bordo
  c.beginPath(); c.moveTo(-31.5, 0); c.quadraticCurveTo(0, 11, 31.5, 0); c.lineTo(30.5, 8.5); c.quadraticCurveTo(0, 18, -30.5, 8.5); c.closePath();
  if (st.paper) { c.fillStyle = st.paper; c.fill(); }
  c.globalAlpha = st.wash; c.fillStyle = mix(p.base, p.light, 0.45); c.fill();
  c.save(); c.clip(); c.fillStyle = p.dark; c.globalAlpha = 0.35; c.fillRect(11, -4, 30, 30); c.restore(); c.globalAlpha = 1;
  if (inkW) { c.strokeStyle = st.ink; c.lineWidth = inkW; c.stroke(); }
  if (st.face) drawFace(c, pose);
}

// Nello stile Fiaba l'umore si legge anche in faccia.
function drawFace(c, pose) {
  const sad = clamp(pose.droop * 1.3 + (pose.pale || 0) * 0.8), t = pose.t || 0, blink = pose.sleep || (t % 4.2) < 0.13;
  c.save(); c.translate(0, 29); c.beginPath(); c.ellipse(0, 1.5, 15, 11, 0, 0, 7); c.fillStyle = 'rgba(255,250,232,.94)'; c.fill();
  c.strokeStyle = c.fillStyle = '#0f3b2c'; c.lineWidth = 1.7; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath();
    if (blink) { c.arc(s * 6, -1, 2.4, 0.15, PI - 0.15); c.stroke(); }
    else { c.ellipse(s * 6, -0.5, 1.7, 2.3, 0, 0, 7); c.fill(); }
    if (sad > 0.35) { c.beginPath(); c.moveTo(s * 3.6, -6.2 - sad); c.lineTo(s * 8.4, -4.4); c.lineWidth = 1.2; c.stroke(); c.lineWidth = 1.7; }
  }
  c.beginPath(); const k = lerp(3, -3, sad); c.moveTo(-3.6, 5.2 - k * 0.3); c.quadraticCurveTo(0, 5.2 + k, 3.6, 5.2 - k * 0.3); c.stroke();
  c.globalAlpha = 0.5 * (1 - sad); c.fillStyle = '#ff8f7a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 10.5, 3.2, 2.3, 1.5, 0, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  if (sad > 0.6 && !pose.sleep) { const q = (t % 2.4) / 2.4; c.fillStyle = '#58b9e8'; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(7.4, 3 + q * 9, 1.4, 2, 0, 0, 7); c.fill(); }
  c.restore();
}

/* ---------- effetti ---------- */
function drawFx(c, rig, pose) {
  const t = pose.t || 0, top = rig.bounds[1], fx = pose.fx;
  if (pose.sleep) {
    c.font = '700 13px Figtree, sans-serif'; c.fillStyle = pose.zz || '#dff3c9';
    for (let i = 0; i < 3; i++) { const q = ((t * 0.22 + i / 3) % 1); c.globalAlpha = Math.sin(q * PI) * 0.9; c.save(); c.translate(24 + q * 16 + Math.sin(q * 7) * 3, top * 0.72 - q * 30); c.scale(0.7 + q * 0.7, 0.7 + q * 0.7); c.fillText('z', 0, 0); c.restore(); }
    c.globalAlpha = 1;
  }
  if (!fx) return;
  const q = fx.q; // 0..1
  if (fx.type === 'water' || fx.type === 'feed') {
    const io = clamp(Math.min(q * 6, (1 - q) * 6)), tilt = clamp((q - 0.1) * 6) * clamp((0.9 - q) * 8);
    c.save(); c.globalAlpha = io; c.translate(68 + (1 - io) * 40, -62); c.rotate(-0.62 * tilt);
    const g = fx.type === 'feed' ? '#f3b43c' : '#8fd0c4', d = fx.type === 'feed' ? '#c4832a' : '#4f9b93';
    c.lineWidth = 4; c.strokeStyle = d; c.beginPath(); c.arc(21, 2, 13, -1.3, 1.5); c.stroke();
    c.fillStyle = g; c.beginPath(); c.moveTo(-15, -15); c.lineTo(17, -15); c.lineTo(20, 17); c.lineTo(-18, 17); c.fill();
    c.beginPath(); c.moveTo(-16, 12); c.lineTo(-42, -12); c.lineTo(-38, -16); c.lineTo(-15, 0); c.fill();
    c.fillStyle = d; c.beginPath(); c.moveTo(5, -15); c.lineTo(17, -15); c.lineTo(20, 17); c.lineTo(7, 17); c.fill();
    c.beginPath(); c.moveTo(-47, -9); c.lineTo(-37, -20); c.lineTo(-34, -17); c.lineTo(-43, -6); c.fill();
    c.restore();
    if (tilt > 0.6) for (let i = 0; i < 22; i++) {
      const f = (t * 1.7 + i / 22 * 3.1) % 1, sx = 22 - (i % 5) * 1.6;
      c.fillStyle = fx.type === 'feed' && i % 3 === 0 ? '#ffd35c' : '#8fd8f5'; c.globalAlpha = 0.9;
      c.beginPath(); c.ellipse(sx - f * (10 + i % 6 * 3), -46 + f * f * 46, 1.2, 2.6, 0.2, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  if (fx.type === 'clean' || fx.type === 'other' || (fx.type !== 'mist' && q > 0.6)) {
    const r = rng(5), k = fx.type === 'clean' || fx.type === 'other' ? 1 : (q - 0.6) / 0.4;
    for (let i = 0; i < 14; i++) {
      const x = lerp(rig.bounds[0], rig.bounds[2], r()) * 0.8, y = lerp(top, 0, r()), a = Math.max(0, Math.sin((t * 1.4 + r() * 2) * PI)) * Math.sin(q * PI) * k, s = 3 + r() * 5;
      c.globalAlpha = a; c.fillStyle = '#fff6b8'; c.beginPath();
      for (let j = 0; j < 8; j++) { const w = j % 2 ? s * 0.26 : s, g = j * PI / 4; c.lineTo(x + Math.cos(g) * w, y + Math.sin(g) * w); } c.fill();
    }
    c.globalAlpha = 1;
  }
  if (fx.type === 'mist') {
    const r = rng(9); c.fillStyle = '#d8f3f7';
    for (let i = 0; i < 46; i++) { const f = (t * 0.6 + r()) % 1, x = lerp(rig.bounds[0], rig.bounds[2], r()), y = lerp(top - 15, -5, r()) + f * 18; c.globalAlpha = Math.sin(f * PI) * 0.7 * Math.sin(q * PI); c.beginPath(); c.arc(x, y, 0.9 + r() * 1.5, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
}

/* ---------- disegno ---------- */
export function drawRig(c, w, h, rig, pose, styleKey = 'gouache', { pad = 0.05, floor = 0.94 } = {}) {
  const st = STYLES[styleKey], B = rig.bounds, py = h * pad;
  const topRoom = rig.hang ? 30 : 6;
  const bw = Math.max(-B[0], B[2]) * 2, bh = B[3] - B[1] + topRoom;
  const k = Math.min((w * (1 - pad * 2)) / bw, (h * floor - py) / bh, h / 190) * rig.sizeScale;
  c.save();
  c.translate(w / 2, h * floor - (rig.hang ? B[3] + (h * floor - py - bh * k) / k / 2 * 0.6 : B[3]) * k);
  c.scale(k, k);
  pose.scale = k;
  poseRig(rig, pose);
  drawPotBack(c, rig, st, pose);
  const leaves = rig.leaves, back = leaves.filter((l) => l.z < 0 && !(l.stem != null && rig.stems[l.stem].z > 0.5));
  const front = leaves.filter((l) => !back.includes(l));
  for (const l of back) drawLeaf(c, l, rig, st, pose);
  for (const s of rig.stems) if (s.z <= 0.5) drawStem(c, s, rig, st, pose);
  const early = front.filter((l) => l.z < 0.35), late = front.filter((l) => l.z >= 0.35);
  for (const l of early) drawLeaf(c, l, rig, st, pose);
  drawPot(c, rig, st, pose);
  for (const s of rig.stems) if (s.z > 0.5) drawStem(c, s, rig, st, pose);
  for (const l of late) drawLeaf(c, l, rig, st, pose);
  drawFx(c, rig, pose);
  c.restore();
}
