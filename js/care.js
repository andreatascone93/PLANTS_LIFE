// Regole di cura: funzioni pure, senza interfaccia. Tutti i giorni sono numeri interi locali.
import { byId } from './species.js';
import { PHASES, phaseIndex, phaseInfo, phaseEnd, setPhase, hempWaterDays, feedsAlways, guideOf, literText, LAST } from './hemp.js';

export const DAY = 864e5;
export const dayOf = (d = new Date()) => { const x = new Date(d); return Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY); };
export const dateOf = (n) => { const u = new Date(n * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export const TASKS = {
  water: { name: 'Acqua', done: 'annaffiata' },
  feed: { name: 'Acqua + concime', done: 'annaffiata e concimata' },
  clean: { name: 'Pulizia foglie', done: 'pulita' },
  mist: { name: 'Nebulizza', done: 'nebulizzata' },
  turn: { name: 'Ruota il vaso', done: 'ruotata' },
  check: { name: 'Controllo parassiti', done: 'controllata' },
  repot: { name: 'Rinvaso', done: 'rinvasata' },
  phase: { name: 'Controlla la fase', done: 'fase controllata' },
};

export const MEDIA = {
  terriccio: ['Terriccio universale', 1], arioso: ['Mix arioso (corteccia, perlite)', 0.9], cocco: ['Fibra di cocco', 0.9],
  sfagno: ['Sfagno', 1.1], semiidro: ['Semi-idrocoltura (argilla, pomice)', 1.6], acqua: ['Solo acqua', 1.2],
};
export const POTS = { plastica: ['Plastica', 1], coccio: ['Coccio', 0.85], ceramica: ['Ceramica smaltata', 1.1], tessuto: ['Tessuto', 0.8], riserva: ['Con riserva d’acqua', 1.5] };
export const LIGHTS = { bassa: ['Poca luce', 1.25], media: ['Luce media', 1], alta: ['Molta luce', 0.88], lampada: ['Lampada LED', 0.92] };
export const SIZES = { S: ['Piccola', 0.9], M: ['Media', 1], L: ['Grande', 1], XL: ['Molto grande', 0.95] };

// Quanto è "estate" ogni mese, da gennaio (0 = pieno inverno, 1 = piena estate).
const SUMMER = [0, 0, 0.35, 0.6, 0.8, 1, 1, 1, 0.7, 0.4, 0.1, 0];
const indoorSun = (p, s) => s.hemp || p.light === 'lampada';

export function intervalOf(p, type, day) {
  const s = byId[p.species], c = s.care, m = dateOf(day).getMonth(), why = [];
  const f = (k, text) => { if (Math.abs(k - 1) > 0.02) why.push([text, Math.round((k - 1) * 100)]); return k; };
  if (type === 'water') {
    const sun = indoorSun(p, s) ? 0.8 : SUMMER[m];
    let d = c.water[1] + (c.water[0] - c.water[1]) * sun, base = Math.round(d);
    if (s.hemp) { const h = hempWaterDays(p); d = h.base; base = Math.round(d); d *= f(h.pot, `vaso da ${h.liters} litri`); }
    else if (p.potCm) d *= f(p.potCm <= 12 ? 0.85 : p.potCm <= 20 ? 1 : p.potCm <= 28 ? 1.15 : 1.3, `vaso da ${p.potCm} cm`);
    d *= f(POTS[p.pot]?.[1] ?? 1, (POTS[p.pot]?.[0] || '').toLowerCase());
    d *= f(MEDIA[p.medium]?.[1] ?? 1, (MEDIA[p.medium]?.[0] || '').toLowerCase());
    d *= f(LIGHTS[p.light]?.[1] ?? 1, (LIGHTS[p.light]?.[0] || '').toLowerCase());
    d *= f(SIZES[p.size]?.[1] ?? 1, `taglia ${(SIZES[p.size]?.[0] || '').toLowerCase()}`);
    if (p.temp != null) d *= f(p.temp > 26 ? 0.85 : p.temp < 17 ? 1.2 : 1, `${p.temp} °C`);
    if (p.hum != null) d *= f(p.hum < 35 ? 0.9 : p.hum > 65 ? 1.15 : 1, `umidità ${p.hum}%`);
    if (p.dormant) d *= f(1.4, 'in riposo');
    if (p.learn) d *= f(p.learn, 'quello che hai osservato');
    return { days: Math.round(clamp(d, s.hemp ? 1 : 2, 60)), base, why };
  }
  if (type === 'feed') {
    if (p.dormant) return { days: null, paused: 'in pausa finché dorme' };
    if (s.hemp) { // un'irrigazione sì e una no, oppure sempre se il substrato è inerte
      if (!phaseInfo(p).feed) return { days: null, paused: phaseIndex(p) > 2 ? 'sospeso in maturazione' : 'non serve ancora' };
      return { days: intervalOf(p, 'water', day).days * (feedsAlways(p) ? 1 : 2) };
    }
    if (!indoorSun(p, s) && SUMMER[m] < 0.2) return { days: null, paused: 'in pausa fino a marzo' };
    return { days: c.feed };
  }
  if (type === 'repot') return { days: s.hemp ? null : 540 };
  if (type === 'turn') return { days: s.rig.habit === 'pole' || s.rig.habit === 'trailing' || s.hemp ? null : 14 };
  if (type === 'check') return { days: s.hemp ? 7 : 21 };
  return { days: c[type] || null };
}

const isWater = (t) => t === 'water' || t === 'feed';
export function lastOf(p, type) {
  let best = null;
  for (const e of p.log) if ((e.t === type || (type === 'water' && isWater(e.t))) && (best == null || e.d > best)) best = e.d;
  return best == null ? null : dayOf(best);
}

// Prossima scadenza di ogni cura. Se non sappiamo quando ha bevuto, si parte dal controllo di oggi.
export function tasksOf(p, today = dayOf()) {
  const out = [], born = dayOf(p.created), hemp = byId[p.species].hemp;
  if (p.phase === 'done') return out;
  const water = nextWater(p, today);
  const feedGap = intervalOf(p, 'feed', Math.max(water.due, today));
  let wet = 'water';
  if (feedGap.days && hemp) {
    const w = p.log.filter((e) => isWater(e.t)).sort((a, b) => b.d - a.d)[0];
    if (feedsAlways(p) || w?.t !== 'feed') wet = 'feed';
  } else if (feedGap.days) {
    const from = lastOf(p, 'feed') ?? born;
    if (Math.max(water.due, today) >= from + feedGap.days - Math.ceil(water.days / 2)) wet = 'feed';
  }
  out.push({ type: wet, ...water });
  if (hemp) { const due = phaseEnd(p); out.push({ type: 'phase', due, days: null, late: Math.max(0, today - due) }); }
  for (const type of ['clean', 'mist', 'turn', 'check', 'repot']) {
    const { days } = intervalOf(p, type, today);
    if (!days) continue;
    let due = (lastOf(p, type) ?? born) + days;
    if (type === 'repot') { // solo a primavera
      const d = dateOf(Math.max(due, today)), mo = d.getMonth();
      if (mo > 5) due = dayOf(new Date(d.getFullYear() + 1, 2, 15)); else if (mo < 2) due = dayOf(new Date(d.getFullYear(), 2, 15));
    }
    out.push({ type, due, days, late: Math.max(0, today - due) });
  }
  return out.sort((a, b) => a.due - b.due);
}
function nextWater(p, today) {
  const last = lastOf(p, 'water');
  if (last == null) return { due: today, days: intervalOf(p, 'water', today).days, late: 0, unknown: true };
  const days = intervalOf(p, 'water', last).days;
  const due = Math.max(last + days, p.snooze ? dayOf(p.snooze) : 0);
  return { due, days, late: Math.max(0, today - due) };
}

/* Stato di salute: da qui nascono postura e colori del disegno. `ahead` guarda avanti
   di N giorni senza annaffiare. */
export function healthOf(p, today = dayOf(), ahead = 0) {
  const s = byId[p.species], ph = s.hemp ? phaseInfo(p) : null, c = ph ? { ...s.care, temp: ph.temp, hum: ph.hum[0], dry: ph.id === 'germ' || ph.id === 'seed' ? 'solo la superficie' : s.care.dry } : s.care, last = lastOf(p, 'water');
  if (p.phase === 'done') return { droop: 0, pale: 0.35, crisp: 0, dust: 0, sleep: 0, soil: 0.5, ratio: 0, every: 0, score: 100, key: 'done', label: 'Ciclo concluso', text: 'Il diario resta qui, le cure sono finite.' };
  const every = intervalOf(p, 'water', last ?? today).days, hardy = c.water[0] >= 13;
  const r = last == null ? (ahead ? 0.5 + ahead / every : 0) : (today + ahead - last) / every;
  const span = hardy ? 1.8 : 1.1;
  const x = clamp((r - 1.05) / span), h = { droop: x * x * (3 - 2 * x), pale: 0, crisp: 0, dust: 0, sleep: p.dormant ? 1 : 0, soil: clamp(r), ratio: r, every };
  const wet = p.log.filter((e) => isWater(e.t)).map((e) => dayOf(e.d)).sort((a, b) => b - a);
  const drowned = !ahead && wet.length >= 4 && (wet[0] - wet[3]) / 3 < every * 0.4 && r < 1;
  if (drowned) { h.pale = 0.9; h.droop = Math.max(h.droop, 0.3); }
  const feed = intervalOf(p, 'feed', today);
  const hungry = feed.days && (today - Math.max(lastOf(p, 'feed') ?? dayOf(p.created), p.phaseStart ?? 0)) / feed.days;
  if (hungry > 2) h.pale = Math.max(h.pale, clamp((hungry - 2) / 2) * 0.6);
  const cg = c.clean && (today - (lastOf(p, 'clean') ?? dayOf(p.created))) / c.clean;
  if (cg > 1.4) h.dust = clamp((cg - 1.4) / 1.6);
  const cold = p.temp != null && p.temp < c.temp[0], hot = p.temp != null && p.temp > c.temp[1] + 2, arid = p.hum != null && p.hum < c.hum - 10, damp = ph && p.hum != null && p.hum > ph.hum[1] + 8 && phaseIndex(p) > 2;
  if (cold) { h.crisp = 0.8; h.droop = Math.max(h.droop, 0.28); }
  if (hot) h.droop = Math.max(h.droop, 0.2);
  if (arid) h.crisp = Math.max(h.crisp, 0.6);
  h.score = Math.round(100 * (1 - clamp(h.droop * 0.75 + h.pale * 0.3 + h.crisp * 0.18 + h.dust * 0.1)));
  const set = (key, label, text) => { h.key = key; h.label = label; h.text = text; };
  if (h.droop > 0.8) set('dry', 'È allo stremo', 'Bagnala a fondo e lascia scolare: molte piante si riprendono in poche ore.');
  else if (drowned) set('wet', 'Troppa acqua', 'La stai bagnando molto più spesso del previsto. Aspetta che il terriccio asciughi.');
  else if (h.droop > 0.3 && !cold && !hot) set('dry', 'Ha molta sete', `Doveva bere ogni ${every} giorni circa.`);
  else if (r > 1.02) set('thirst', 'Ha sete', `Prima di bagnare deve asciugare: ${c.dry}.`);
  else if (cold) set('cold', 'Ha freddo', `Sotto i ${c.temp[0]} °C soffre. Spostala lontano da vetri e correnti.`);
  else if (hot) set('hot', 'Ha caldo', `Sta meglio sotto i ${c.temp[1]} °C.`);
  else if (arid) set('arid', 'Aria troppo asciutta', `Vorrebbe almeno il ${c.hum}% di umidità.`);
  else if (damp) set('humid', 'Aria troppo umida', `In questa fase sta meglio sotto il ${ph.hum[1]}%: le cime rischiano la muffa. Fai girare l’aria.`);
  else if (h.pale > 0.2) set('hungry', 'Ha fame', 'Le foglie sbiadiscono: è ora di un po’ di concime.');
  else if (h.dust > 0.25) set('dust', 'È impolverata', 'Una passata con un panno umido e respira meglio.');
  else if (last == null && !ahead) set('new', 'Da conoscere', 'Dimmi quando l’hai annaffiata l’ultima volta.');
  else if (p.dormant) set('sleep', 'Dorme', 'È a riposo: poca acqua, niente concime, lontano dal freddo.');
  else set('ok', 'Sta benissimo', 'Continua così.');
  return h;
}

// Calendario simulato: suppone che ogni cura venga fatta il giorno previsto.
export function planOf(plants, today = dayOf(), horizon = 60) {
  const out = [];
  for (const p of plants) {
    const q = { ...p, log: [...p.log], snooze: p.snooze };
    for (let guard = 0; guard < 400; guard++) {
      const t = tasksOf(q, today)[0];
      if (!t || Math.max(t.due, today) > today + horizon) break;
      const day = Math.max(t.due, today);
      const water = byId[p.species].hemp && isWater(t.type) ? guideOf(q, t.type, day) : null;
      const how = water && [water.ml && `circa ${literText(water.ml)}`, `pH ${water.ph.join('-').replace(/\./g, ',')}`].filter(Boolean).join(', ');
      out.push({ plant: p.id, type: t.type, day, late: t.late, unknown: t.unknown, how });
      if (t.type === 'phase') { const n = phaseIndex(q) + 1; setPhase(q, n < LAST ? PHASES[n].id : 'done', day); continue; }
      q.log.push({ t: t.type, d: dateOf(day).getTime() });
    }
  }
  return out.sort((a, b) => a.day - b.day);
}

// File .ics: un promemoria al giorno con dentro tutte le cure di quel giorno.
export function toICS(plan, nameOf, hour = 9, now = new Date()) {
  const esc = (s) => s.replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const p2 = (n) => String(n).padStart(2, '0');
  const fold = (l) => { const o = []; let cur = '', size = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (size + b > 74) { o.push(cur); cur = ' '; size = 1; } cur += ch; size += b; } o.push(cur); return o.join('\r\n'); };
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const days = Map.groupBy ? Map.groupBy(plan, (t) => t.day) : plan.reduce((m, t) => m.set(t.day, [...(m.get(t.day) || []), t]), new Map());
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Plants Life//IT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Plants Life'];
  for (const [day, list] of days) {
    const d = dateOf(day), ymd = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
    const lines = list.map((t) => `${TASKS[t.type].name}: ${nameOf(t.plant)}${t.how ? ` (${t.how})` : ''}`);
    L.push('BEGIN:VEVENT', `UID:cure-${ymd}@plants-life`, `DTSTAMP:${stamp}`, `DTSTART:${ymd}T${p2(hour)}0000`, 'DURATION:PT15M',
      'SUMMARY:' + esc(list.length === 1 ? lines[0] : `Piante: ${list.length} cure`), 'DESCRIPTION:' + esc(lines.join('\n') + '\nPrima di annaffiare, controlla il terriccio.'),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:' + esc(lines.join(', ')), 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
