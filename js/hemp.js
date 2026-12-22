// Canapa: fasi di crescita e guida a ogni irrigazione. Funzioni pure.
// Durate, volumi e frequenze sono stime di partenza: contano i segni della pianta, il peso
// del vaso e quanta acqua esce dal fondo, che l'app usa per correggere il volume seguente.
import { byId } from './species.js';

export const PHASES = [
  { id: 'germ', name: 'Germinazione', days: [5, 5], water: 3, vol: [0.015, 0.02], feed: 0, hum: [65, 80], temp: [21, 27], light: ['18-20 ore, tenue', '18 ore, tenue'],
    next: 'Le due foglioline tonde sono aperte e spunta la prima coppia dentellata.', note: 'Terriccio umido, mai fradicio. Bastano pochi millilitri vicino al seme.' },
  { id: 'seed', name: 'Piantina', days: [12, 16], water: 4, vol: [0.04, 0.08], feed: 0, hum: [60, 70], temp: [20, 27], light: ['18-20 ore', '18 ore'],
    next: 'Ha tre o quattro coppie di foglie dentellate e cresce ogni giorno.', note: 'L’errore più comune qui è troppa acqua: bagna un anello attorno al fusto, non tutto il vaso.' },
  { id: 'veg', name: 'Crescita', days: [16, 35], water: 4, vol: [0.1, 0.18], feed: 0.5, hum: [50, 65], temp: [20, 28], light: ['18-20 ore', '18 ore'],
    next: ['Ai nodi compaiono i primi pistilli chiari.', 'La fai fiorire tu: porta la luce a 12 ore al giorno, poi conferma.'], note: 'Ora beve davvero: bagna a fondo, poi aspetta che il vaso torni leggero.' },
  { id: 'pre', name: 'Prefioritura', days: [12, 14], water: 3, vol: [0.18, 0.2], feed: 0.5, hum: [45, 60], temp: [20, 27], light: ['18-20 ore', '12 ore'],
    next: 'I ciuffi di pistilli si uniscono in piccole cime.', note: 'Cresce in fretta e la sete aumenta. Passa pian piano dal concime da crescita a quello da fioritura.' },
  { id: 'flower', name: 'Fioritura', days: [25, 35], water: 3, vol: [0.2, 0.2], feed: 0.5, hum: [40, 50], temp: [19, 26], light: ['18-20 ore', '12 ore'],
    next: 'I pistilli da chiari diventano in buona parte arancioni.', note: 'Mai lasciarla appassire, e mai bagnare le cime: l’umidità lì porta muffa.' },
  { id: 'ripe', name: 'Maturazione', days: [12, 14], water: 3, vol: [0.18, 0.15], feed: 0, hum: [40, 50], temp: [18, 25], light: ['18-20 ore', '12 ore'],
    next: 'Il ciclo è finito.', note: 'Solo acqua semplice. Le foglie grandi che ingialliscono adesso sono normali.' },
];
export const LAST = PHASES.length;
export const phaseIndex = (p) => { const i = PHASES.findIndex((f) => f.id === p.phase); return p.phase === 'done' ? LAST : i < 0 ? 0 : i; };
export const phaseOf = (p) => PHASES[Math.min(LAST - 1, phaseIndex(p))];
const pick = (v, auto) => (Array.isArray(v) ? v[auto ? 0 : 1] : v);

export function phaseInfo(p, i = phaseIndex(p)) {
  const s = byId[p.species], f = PHASES[Math.min(i, LAST - 1)];
  return { ...f, days: Math.round(pick(f.days, s.auto) * (i >= 2 ? s.pace || 1 : 1)), light: pick(f.light, s.auto), next: pick(f.next, s.auto) };
}
// Giorno d'inizio di ogni fase: quelle passate se note, le future previste.
export function timeline(p, today) {
  const at = phaseIndex(p), out = [];
  let day = p.phaseStart;
  for (let i = 0; i < LAST; i++) {
    const past = p.phaseLog?.[PHASES[i].id];
    if (i < at) { out.push({ ...PHASES[i], state: 'past', day: past ?? null }); continue; }
    if (i > at) day = Math.max(today + 1, i === at + 1 ? phaseEnd(p) : day + phaseInfo(p, i - 1).days);
    out.push({ ...PHASES[i], state: i === at ? 'now' : 'next', day });
  }
  return out;
}
export const phaseEnd = (p) => Math.max(p.phaseStart + phaseInfo(p).days, p.phaseWait || 0);
export function setPhase(p, id, today) {
  p.phaseLog = { ...p.phaseLog, [p.phase]: p.phaseStart, [id]: today };
  p.phase = id; p.phaseStart = today; p.phaseWait = null;
}
// Schede salvate dalla prima versione, che aveva solo tre stadi.
export function upgrade(p, day) {
  if (!byId[p.species]?.hemp || p.phase) return p;
  p.phase = { 0: 'seed', 1: 'veg', 2: 'flower' }[p.stage] || 'germ'; p.phaseStart = day; p.phaseLog = {};
  return p;
}

export const litersOf = (p) => p.potL || (p.potCm ? Math.round(0.000565 * p.potCm ** 3 * 10) / 10 : null);
const INERT = ['cocco', 'semiidro', 'sfagno'];
export const feedsAlways = (p) => p.medium === 'acqua' || INERT.includes(p.medium);

export function hempWaterDays(p) {
  const s = byId[p.species], L = litersOf(p);
  const own = (s.care.water[0] + s.care.water[1]) / 2 / 5;
  return { base: phaseOf(p).water * own, pot: L ? Math.max(0.6, Math.min(1.4, (L / 11) ** 0.35)) : 1, liters: L };
}

const round = (ml) => (ml < 100 ? Math.max(20, Math.round(ml / 10) * 10) : Math.round(ml / 50) * 50);
export const literText = (ml) => (ml >= 1000 ? `${(ml / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })} litri` : `${ml} ml`);

// Istruzioni per una singola irrigazione, nel giorno `day`. type: 'water' o 'feed'.
export function guideOf(p, type, day) {
  const f = phaseInfo(p), L = litersOf(p), i = phaseIndex(p), hydro = p.medium === 'acqua', young = i < 2;
  const t = Math.max(0, Math.min(1, (day - p.phaseStart) / f.days));
  const ml = L && !hydro ? round(L * 1000 * (f.vol[0] + (f.vol[1] - f.vol[0]) * t) * (p.volK || 1)) : null;
  const inert = feedsAlways(p), feed = type === 'feed';
  const ph = inert ? [5.6, 6.3] : [6, 6.8];
  const why = f.feed ? 'Questa volta solo acqua: alternarla al concime evita accumuli di sali.'
    : i === 5 ? 'Niente concime fino alla fine.' : 'Niente concime: a questa età il terriccio basta.';
  const steps = hydro
    ? ['Riporta il livello al segno.', feed ? 'Ripristina la soluzione a metà della dose in etichetta.' : 'Aggiungi solo acqua.', 'Controlla il pH dopo aver mescolato e che l’acqua sia ossigenata.']
    : [
      young ? 'Tocca il terriccio: deve essere asciutto in superficie, non oltre.' : 'Solleva il vaso: se è ancora pesante, aspetta un giorno e ricontrolla.',
      ...(feed ? ['Sciogli il concime a metà della dose in etichetta, poi misura il pH.'] : ['Porta l’acqua a temperatura ambiente e misura il pH.']),
      ...(young ? ['Versa piano in un anello largo quanto le foglie, senza bagnarle.', 'Non deve uscire acqua dal fondo.']
        : ['Bagna metà dose su tutta la superficie, aspetta 10-15 minuti, poi versa il resto.', 'Fermati quando dal fondo esce un filo d’acqua, poi svuota il sottovaso.']),
      ...(i >= 4 ? ['Bagna al mattino o a inizio luce e non toccare le cime con l’acqua.'] : []),
    ];
  return { ml, liters: L, hydro, ph, feed, feedText: feed ? 'metà della dose in etichetta' : 'solo acqua', why: feed ? (i >= 3 ? 'Usa il concime da fioritura.' : 'Usa il concime da crescita.') : why, steps, drain: !young && !hydro, note: f.note };
}

// Dopo ogni irrigazione il drenaggio dice se il volume era giusto.
export const DRAIN = { no: ['Non è uscita acqua', 1.15], poco: ['È uscito un filo d’acqua', 1], tanto: ['Ne è uscita tanta', 0.88] };
export const nextVolume = (p, drain) => Math.max(0.5, Math.min(1.8, (p.volK || 1) * (phaseIndex(p) < 2 && drain === 'no' ? 1 : DRAIN[drain]?.[1] ?? 1)));
export function readingNote(p, { ph, ec, drain }) {
  const g = guideOf(p, 'water', p.phaseStart), out = [];
  if (ph != null && (ph < g.ph[0] - 0.2 || ph > g.ph[1] + 0.2)) out.push(`pH ${String(ph).replace('.', ',')} è fuori dall’intervallo ${g.ph.join('-').replace(/\./g, ',')}: correggilo la prossima volta, poco per volta.`);
  if (ec != null && ec > 2.2) out.push('EC sopra 2,2: troppi sali. Dai solo acqua alla prossima e dimezza il concime.');
  if (drain === 'no' && g.drain) out.push('Alla prossima aumento un po’ il volume.');
  if (drain === 'tanto') out.push('Alla prossima riduco un po’ il volume.');
  return out.join(' ');
}
