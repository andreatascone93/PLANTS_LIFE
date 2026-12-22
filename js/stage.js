// Collega i <canvas> della pagina al motore e li anima con un solo orologio.
import { buildRig, drawRig } from './engine.js';
import { byId } from './species.js';
import { paintBackdrop } from './backdrop.js';

const rigs = new Map(), poses = new Map(), scenes = new Set();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const seen = new IntersectionObserver((es) => es.forEach((e) => { const s = e.target._scene; if (!s) return; s.on = e.isIntersecting; if (s.on) { s.rig = s.rig || rigOf(s); fit(s); } }), { rootMargin: '80px' });
const sizes = new ResizeObserver((es) => es.forEach((e) => fit(e.target._scene)));

function rigOf(o) {
  const k = [o.species, o.seed, o.size, o.pot, o.stage].join('|');
  if (!rigs.has(k)) { if (rigs.size > 160) rigs.clear(); rigs.set(k, buildRig(byId[o.species], o)); }
  return rigs.get(k);
}
function fit(s) {
  if (!s || !s.on) return; // fuori vista: niente disegno e niente memoria
  const r = s.el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  if (!r.width) return;
  s.w = r.width; s.h = r.height; s.d = d;
  s.el.width = Math.round(r.width * d); s.el.height = Math.round(r.height * d);
  if (s.hero) { s.bg = document.createElement('canvas'); s.bg.width = s.el.width; s.bg.height = s.el.height; const c = s.bg.getContext('2d'); c.scale(d, d); paintBackdrop(c, s.w, s.h, s.style, s.hour, 0.92); }
  s.dirty = true;
}

/* opts: { species, seed, size, pot, stage, style, pose, key, hero, hour, still, zz } */
export function mount(el, opts) {
  const s = { el, ...opts, rig: null, on: false, dirty: true };
  if (opts.key && !poses.has(opts.key)) poses.set(opts.key, { ...opts.pose, lift: 0 });
  s.cur = opts.key ? poses.get(opts.key) : { ...opts.pose, lift: 0 };
  el._scene = s; scenes.add(s); seen.observe(el); sizes.observe(el);
  return s;
}
export function clearStage() { for (const s of scenes) { seen.unobserve(s.el); sizes.unobserve(s.el); } scenes.clear(); }
export function setPose(key, pose) { for (const s of scenes) if (s.key === key) { s.pose = pose; s.dirty = true; } }

const FX = 2.9; // secondi
export function play(key, type, pose) {
  const cur = poses.get(key); if (!cur) return;
  cur.fx = { type, t0: performance.now() / 1000 };
  for (const s of scenes) if (s.key === key) { s.next = pose; s.dirty = true; }
}

let lastT = 0;
function tick(ms) {
  requestAnimationFrame(tick);
  if (ms - lastT < 30) return;
  const dt = Math.min(0.1, (ms - lastT) / 1000), t = ms / 1000; lastT = ms;
  const moved = new Set();
  for (const s of scenes) {
    if (!s.on || !s.w || ((s.still || calm.matches) && !s.dirty && !s.cur.fx)) continue;
    const c = s.cur;
    let fx = null;
    if (c.fx) {
      const q = (t - c.fx.t0) / FX;
      if (q >= 1) { c.fx = null; if (s.next) { s.pose = s.next; s.next = null; } s.dirty = true; } else { fx = { type: c.fx.type, q }; if (q > 0.45 && s.next) { s.pose = s.next; s.next = null; } }
    }
    if (!moved.has(c)) {
      moved.add(c);
      const still = calm.matches || s.still;
      for (const k of ['droop', 'pale', 'crisp', 'dust', 'soil', 'sleep']) { const to = s.pose[k] || 0; c[k] = still ? to : (c[k] || 0) + (to - (c[k] || 0)) * Math.min(1, dt * (s.fast ? 7 : 1.7)); }
      c.lift = fx && fx.q > 0.5 ? Math.sin((fx.q - 0.5) * Math.PI * 6) * (1 - fx.q) * 1.4 : 0;
    }
    const g = s.el.getContext('2d');
    g.setTransform(s.d, 0, 0, s.d, 0, 0);
    if (s.bg) g.drawImage(s.bg, 0, 0, s.w, s.h); else g.clearRect(0, 0, s.w, s.h);
    drawRig(g, s.w, s.h, s.rig, { ...c, sleep: c.sleep > 0.5 ? 1 : 0, t: s.still || calm.matches ? 1 : t, sway: 1 - (c.droop || 0) * 0.5, fx, zz: s.zz }, s.style, s.hero ? { floor: 0.92, pad: 0.07 } : { floor: 0.97, pad: 0.03 });
    s.dirty = false;
  }
}
requestAnimationFrame(tick);
