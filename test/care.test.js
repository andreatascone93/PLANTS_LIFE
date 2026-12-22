import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES } from '../js/species.js';
import { dayOf, dateOf, intervalOf, tasksOf, healthOf, planOf, toICS, DAY } from '../js/care.js';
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
    for (const stage of s.hemp ? [0, 1, 2] : [undefined]) assert.ok(buildRig(s, { stage, size: 'S' }).bounds.every(Number.isFinite), s.id);
    const plan = planOf([plant({ species: s.id, log: [ago(3)] })], T, 60);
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
