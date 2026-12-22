// Dati salvati sul dispositivo. Nessun server: tutto resta nel browser.
const KEY = 'plantslife.v1';
import { byId } from './species.js';
import { upgrade } from './hemp.js';
import { dayOf } from './care.js';
const uid = () => Math.random().toString(36).slice(2, 9);
export const newPlant = (o) => ({ id: uid(), nick: '', size: 'M', potCm: null, pot: 'plastica', medium: 'terriccio', light: 'media', room: '', temp: null, hum: null, dormant: false, note: '', log: [], created: Date.now(), ...o });

const START = [
  { species: 'dracaena-lemon-lime' }, { species: 'monstera-deliciosa', light: 'alta' }, { species: 'monstera-thai', light: 'alta' },
  { species: 'dieffenbachia' }, { species: 'pothos' }, { species: 'anthurium-clarinervium', dormant: true, medium: 'arioso' },
];
const fresh = () => ({ plants: START.map((o, i) => newPlant({ ...o, look: i })), settings: { style: 'gouache', hour: 9 } });

function sane(d) { return d && Array.isArray(d.plants) && d.plants.every((p) => typeof p.id === 'string' && typeof p.species === 'string' && Array.isArray(p.log)); }
export function parseBackup(text) {
  const d = JSON.parse(text);
  if (!sane(d)) throw new Error('formato');
  return { plants: d.plants.map((p) => ({ ...newPlant({}), ...p, id: p.id.replace(/[^a-z0-9]/gi, '') || uid() })), settings: { style: 'gouache', hour: 9, ...d.settings } };
}
function load() {
  try { const t = localStorage.getItem(KEY); if (t) return parseBackup(t); } catch { /* dati illeggibili o memoria negata: si riparte */ }
  return fresh();
}
export const db = load();
for (const p of db.plants) if (byId[p.species]) upgrade(p, dayOf(p.created));
export let saved = true;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); saved = true; } catch { saved = false; } }
