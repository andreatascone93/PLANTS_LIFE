import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES } from '../js/species.js';
import { dayOf, dateOf, intervalOf, tasksOf, healthOf, planOf, toICS, DAY } from '../js/care.js';
import { PHASES, guideOf, nextVolume, phaseIndex, timeline, upgrade } from '../js/hemp.js';
import { buildRig } from '../js/engine.js';

const NOW = new Date(2026, 11, 22, 10), T = dayOf(NOW);
const ago = (d, t = 'water') => ({ t, d: dateOf(T - d).getTime() + 36e5 * 9 });
const plant = (o = {}) => ({ id: 'x', species: 'monstera-deliciosa', size: 'M', pot: 'plastica', medium: 'terriccio', light: 'media', temp: null, hum: null, log: [], created: NOW.getTime() - DAY, ...o });

test('i giorni fanno andata e ritorno, anche col cambio d’ora', () => {
  for (let d = T - 400; d < T + 400; d++) assert.equal(dayOf(dateOf(d)), d);
});
test('senza storia si controlla oggi e il disegno non è triste', () => {
  const p = plant(), w = tasksOf(p, T).find((t) => t.unknown);
  assert.equal(w.due, T); assert.equal(healthOf(p, T).droop, 0); assert.equal(healthOf(p, T).key, 'new');
});
test('più giorni senza acqua, più la pianta si affloscia', () => {
  let prev = -1;
  for (const d of [0, 10, 18, 24, 30, 40]) { const h = healthOf(plant({ log: [ago(d)] }), T); assert.ok(h.droop >= prev); prev = h.droop; }
  assert.equal(healthOf(plant({ log: [ago(1)] }), T).droop, 0); assert.ok(prev > 0.9);
});
test('guardare avanti equivale ad aspettare', () => {
  assert.equal(healthOf(plant({ log: [ago(20)] }), T).droop, healthOf(plant({ log: [ago(5)] }), T, 15).droop);
});
test('d’inverno si annaffia meno e non si concima', () => {
  const p = plant(), july = dayOf(new Date(2026, 6, 10));
  assert.ok(intervalOf(p, 'water', T).days > intervalOf(p, 'water', july).days);
  assert.equal(intervalOf(p, 'feed', T).days, null); assert.ok(intervalOf(p, 'feed', july).days);
});
test('una pianta in riposo beve meno e non riceve concime', () => {
  const p = plant({ species: 'anthurium-clarinervium' }), july = dayOf(new Date(2026, 6, 10));
  assert.ok(intervalOf({ ...p, dormant: true }, 'water', july).days > intervalOf(p, 'water', july).days);
  assert.equal(intervalOf({ ...p, dormant: true }, 'feed', july).days, null);
});
test('troppa acqua si riconosce', () => assert.equal(healthOf(plant({ log: [ago(0), ago(2), ago(4), ago(6)] }), T).key, 'wet'));
test('rimandare sposta la scadenza', () => {
  const p = plant({ log: [ago(30)] }); assert.ok(tasksOf(p, T).find((t) => t.type === 'water').late > 0);
  p.snooze = NOW.getTime() + 3 * DAY; assert.equal(tasksOf(p, T).find((t) => t.type === 'water').due, T + 3);
});
test('ogni specie ha un disegno e un calendario finito', () => {
  for (const s of SPECIES) {
    for (const stage of s.hemp ? [0, 1, 2, 3, 4, 5] : [undefined]) assert.ok(buildRig(s, { stage, size: 'S' }).bounds.every(Number.isFinite), s.id);
    const plan = planOf([plant({ species: s.id, log: [ago(3)], ...(s.hemp ? { phase: 'germ', phaseStart: T } : {}) })], T, 60);
    assert.ok(plan.length && plan.length < 120 && plan.every((t) => t.day >= T && t.day <= T + 60), s.id);
  }
});
test('il calendario raggruppa per giorno e rispetta il formato', () => {
  const plan = planOf([plant({ log: [ago(2)] }), plant({ id: 'y', species: 'pothos', log: [ago(2)] })], T, 60);
  const ics = toICS(plan, (id) => (id === 'x' ? 'Monstera, la grande' : 'Però è lunghissimo questo nome di pianta davvero'), 9, NOW);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, new Set(plan.map((t) => t.day)).size);
  assert.ok(ics.includes('Monstera\\, la grande'));
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
});

const hemp = (o = {}) => plant({ species: 'canapa-autofiorente', potL: 11, phase: 'veg', phaseStart: T - 2, ...o });
test('il ciclo simulato attraversa tutte le fasi e poi si ferma', () => {
  const plan = planOf([hemp({ phase: 'germ', phaseStart: T, log: [ago(1)] })], T, 200);
  assert.equal(plan.filter((t) => t.type === 'phase').length, PHASES.length);
  const end = plan.filter((t) => t.type === 'phase').at(-1).day;
  assert.ok(end - T > 70 && end - T < 95); assert.ok(plan.every((t) => t.day <= end));
  assert.deepEqual(timeline(hemp({ phase: 'germ', phaseStart: T }), T).slice(1).map((f) => f.day), plan.filter((t) => t.type === 'phase').slice(0, -1).map((t) => t.day));
});
test('il concime si alterna all’acqua, e manca nelle fasi giuste', () => {
  const kinds = (o) => planOf([hemp(o)], T, 14).filter((t) => t.type === 'water' || t.type === 'feed').map((t) => t.type);
  const veg = kinds({ log: [ago(1, 'water')] }); veg.slice(1).forEach((k, i) => assert.notEqual(k, veg[i]));
  assert.ok(kinds({ phase: 'seed', phaseStart: T, log: [ago(1)] }).slice(0, 2).every((k) => k === 'water'));
  assert.ok(kinds({ phase: 'ripe', phaseStart: T, log: [ago(1)] }).every((k) => k === 'water'));
  assert.ok(kinds({ medium: 'cocco', log: [ago(1)] }).every((k) => k === 'feed'));
});
test('il volume cresce con la fase e col vaso, e si corregge col drenaggio', () => {
  const ml = (o) => guideOf(hemp({ phaseStart: T, ...o }), 'water', T).ml;
  assert.ok(ml({ phase: 'germ' }) < ml({ phase: 'seed' }) && ml({ phase: 'seed' }) < ml({ phase: 'veg' }) && ml({ phase: 'veg' }) < ml({ phase: 'flower' }));
  assert.ok(ml({ potL: 20 }) > ml({ potL: 7 })); assert.equal(ml({ potL: null, potCm: null }), null);
  assert.ok(nextVolume(hemp(), 'no') > 1 && nextVolume(hemp(), 'tanto') < 1); assert.equal(nextVolume(hemp({ phase: 'seed' }), 'no'), 1);
});
test('le schede vecchie ricevono una fase', () => {
  const p = upgrade(hemp({ phase: undefined, stage: 2 }), T); assert.equal(p.phase, 'flower'); assert.equal(phaseIndex(p), 4);
  assert.equal(upgrade(plant(), T).phase, undefined);
});
test('conclusa, la pianta non chiede più niente', () => assert.deepEqual(tasksOf(hemp({ phase: 'done' }), T), []));

test('il database non ha doppioni e ogni scheda è completa', () => {
  assert.equal(new Set(SPECIES.map((s) => s.id)).size, SPECIES.length);
  assert.equal(new Set(SPECIES.map((s) => s.name)).size, SPECIES.length);
  for (const s of SPECIES) {
    const c = s.care;
    assert.ok(s.latin && s.group && s.tip, s.id);
    assert.ok(['bassa', 'media', 'alta'].includes(c.light) || s.hemp, s.id);
    assert.ok(c.water.every((d) => d > 0) && c.temp[0] < c.temp[1] && c.feed > 0, s.id);
    assert.ok([true, false, null].includes(c.toxic), s.id);
  }
});
