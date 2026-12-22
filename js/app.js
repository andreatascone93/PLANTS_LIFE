import { SPECIES, byId } from './species.js';
import { STYLES } from './engine.js';
import { TASKS, MEDIA, POTS, LIGHTS, SIZES, DAY, dayOf, dateOf, intervalOf, tasksOf, healthOf, planOf, toICS } from './care.js';
import { PHASES, LAST, DRAIN, phaseIndex, phaseInfo, phaseEnd, setPhase, timeline, guideOf, nextVolume, readingNote, literText } from './hemp.js';
import { db, save, saved, newPlant, parseBackup } from './store.js';
import { mount, clearStage, setPose, play } from './stage.js';

const $ = (s, r = document) => r.querySelector(s), view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const plantOf = (id) => db.plants.find((p) => p.id === id);
const isoDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const comma = (v) => String(v).replace('.', ',');
const nameOf = (p) => p.nick || byId[p.species].name;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
db.plants = db.plants.filter((p) => byId[p.species]);

const ICON = {
  water: '<path d="M12 2c4 5.2 6.5 8.8 6.5 12.200a6.5 6.5 0 0 1-13 0C5.5 10.8 8 7.2 12 2Zm-3.6 12.300c0 2 1.3 3.7 3.3 4.200v-1.700c-1-.4-1.6-1.3-1.6-2.500H8.400Z"/>',
  feed: '<path d="M8.5 2c3 4 5 6.7 5 9.500a5 5 0 0 1-10 0C3.5 8.7 5.5 6 8.5 2ZM17 11c.2 2-.4 3.3-1.6 4.3 1.6-.1 3 .3 4.6 1.7-1.8 1-3.3 1.1-4.7.5V22h-2v-4.500c-1.4.6-2.9.5-4.7-.5 1.6-1.4 3-1.8 4.6-1.700C14.5 14 15.3 12.5 17 11Z"/>',
  clean: '<path d="M4 9c4-3 6 1 10-1.5 2.3-1.4 4.5-1 6 0L19 19c-3-1.5-4.5 1.3-7.5 1.300S7 18 4.5 19.500L4 9Zm4 2 .4 4.5 1.7-.2-.4-4.500L8 11Zm5.5-.5.3 4.5 1.7-.1-.3-4.5-1.7.1ZM17 2l.7 1.8 1.8.7-1.8.7L17 7l-.7-1.8-1.8-.7 1.8-.7L17 2Z"/>',
  mist: '<path d="M7 9h7v3l2 2v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7l2-2V9Zm0-5h9v3H7V4Zm11.5-1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.400Zm3 3.500a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.400Zm-3 2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.400Z"/>',
  turn: '<path d="M12 4a8 8 0 0 1 7.7 5.800L22 9l-2.5 5.500L14.7 11l2.8-.6A5.8 5.8 0 0 0 6.9 9.300L5 8.200A8 8 0 0 1 12 4ZM4.5 9.5 9.3 13l-2.8.6a5.8 5.8 0 0 0 10.6 1.100l1.9 1.100A8 8 0 0 1 4.3 14.200L2 15l2.5-5.500Z"/>',
  check: '<path d="M10.5 3a7.5 7.5 0 0 1 6 12l4.3 4.3-1.6 1.6-4.3-4.300A7.5 7.5 0 1 1 10.5 3Zm0 2.200a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.600Zm0 1.800c1.5 0 2.5 1.2 2.5 3.300S12 14 10.5 14 8 12.5 8 10.3 9 7 10.5 7Z"/>',
  repot: '<path d="M4 11h16v3h-1.200L17.5 22h-11L5.2 14H4v-3Zm7-1V7C8 7.2 6.2 5.6 6 2.5 9 2.3 11 3.5 11.8 5.8 12.5 4 14.5 2.6 18 3c-.2 3.2-2 4.7-5 4.700V10h-2Z"/>',
  phase: '<path d="M11 21v-6.200C6.8 14.8 4 12 4 7.500c4 0 6.5 1.5 7.6 4.300C12 7 14.8 4 20 3.500c.2 6-2.5 9.3-7 10V21h-2Z"/>',
  add: '<path d="M10.7 4h2.600v6.700H20v2.600h-6.700V20h-2.600v-6.700H4v-2.600h6.700V4Z"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- date in parole ---------- */
const fmt = (day) => dateOf(day).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
function whenText(due, today = dayOf()) {
  const d = due - today;
  if (d < 0) return `in ritardo di ${plural(-d, 'giorno', 'giorni')}`;
  return d === 0 ? 'oggi' : d === 1 ? 'domani' : d < 21 ? `tra ${d} giorni` : `il ${dateOf(due).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(d > 300 ? { year: 'numeric' } : {}) })}`;
}
const everyText = (d) => (d >= 300 ? 'circa ogni 18 mesi, a primavera' : d === 1 ? 'ogni giorno' : `ogni ${d} giorni`);

/* ---------- disegni ---------- */
const cv = (kind, id, extra = '') => `<canvas data-${kind}="${esc(id)}" role="img" ${extra}></canvas>`;
const lookOf = (p) => ({ species: p.species, seed: p.id, size: p.size, pot: p.look ?? 0, stage: byId[p.species].hemp ? Math.min(LAST - 1, phaseIndex(p)) : undefined });
function paint(root = view) {
  const hour = new Date().getHours(), style = db.settings.style, night = hour < 6 || hour >= 20;
  for (const el of root.querySelectorAll('canvas[data-plant],canvas[data-mini],canvas[data-hero]')) {
    const p = plantOf(el.dataset.plant || el.dataset.mini || el.dataset.hero), h = healthOf(p);
    el.setAttribute('aria-label', `${nameOf(p)}: ${h.label.toLowerCase()}`);
    if (el.dataset.mini) mount(el, { ...lookOf(p), style, pose: h, still: true });
    else mount(el, { ...lookOf(p), style, pose: h, key: p.id, hero: !!el.dataset.hero, hour, zz: el.dataset.hero && night ? '#f3f7df' : '#17382a' });
  }
  for (const el of root.querySelectorAll('canvas[data-species]')) {
    const s = byId[el.dataset.species]; el.setAttribute('aria-label', `Illustrazione: ${s.name}`);
    mount(el, { species: s.id, seed: s.id, size: 'L', pot: SPECIES.indexOf(s), stage: s.hemp ? 4 : undefined, style, pose: {}, still: !el.dataset.live, hero: !!el.dataset.live, hour, key: el.dataset.live ? 'specie-' + s.id : undefined });
  }
  for (const el of root.querySelectorAll('canvas[data-phase]')) {
    const [species, seed, i, pot] = el.dataset.phase.split('|'); el.setAttribute('aria-label', `Illustrazione della fase ${PHASES[i].name.toLowerCase()}`);
    mount(el, { species, seed, size: 'M', pot: +pot, stage: +i, style, pose: {}, still: true });
  }
  for (const el of root.querySelectorAll('canvas[data-style-demo]')) mount(el, { species: 'monstera-thai', seed: 'demo', size: 'L', pot: 1, style: el.dataset.styleDemo, pose: { droop: 0 }, hero: true, hour: 11, key: 'demo-' + el.dataset.styleDemo });
}

/* ---------- pagine ---------- */
const PAGES = {
  serra() {
    const today = dayOf(), due = dueNow(), n = due.length, hour = new Date().getHours();
    const hello = hour < 6 ? 'Buonanotte' : hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const unknown = db.plants.filter((p) => healthOf(p).key === 'new').length;
    const line = !db.plants.length ? 'La serra è vuota: scegli la prima pianta dall’erbario.'
      : unknown ? `Tocca ogni pianta e dimmi quando ha bevuto l’ultima volta: ${unknown === 1 ? 'ne manca 1' : `ne mancano ${unknown}`}.`
      : n ? `Oggi ${n === 1 ? 'c’è una cura' : `ci sono ${n} cure`} da fare.` : 'Tutto fatto, oggi le piante non hanno bisogno di niente.';
    return `<header class="top"><div><h1>${hello}, serra</h1><p class="soft">${line}</p></div>${n && !unknown ? '<a class="btn push" href="#cure">Vedi le cure</a>' : ''}</header>
<section class="house"><div class="shelves">${db.plants.map((p) => {
      const h = healthOf(p, today), t = tasksOf(p, today).find((x) => x.type === 'water' || x.type === 'feed'), bad = ['dry', 'thirst', 'wet', 'cold', 'hot', 'humid'].includes(h.key);
      const sub = t && (h.key === 'ok' || h.key === 'sleep') ? `${h.key === 'sleep' ? 'Dorme, ' : ''}acqua ${whenText(t.due)}` : h.label;
      return `<a class="pot" href="#pianta-${p.id}">${cv('plant', p.id)}<span class="plank"><span class="tag">${esc(nameOf(p))}<em class="${bad ? 'bad' : ''}">${cap(sub)}</em></span></span></a>`;
    }).join('')}<a class="pot add" href="#erbario">${icon('add')}Aggiungi una pianta</a></div></section>${saved ? '' : '<p class="panel" style="margin-top:18px">Questo browser non permette di salvare i dati: chiudendo la pagina andranno persi.</p>'}`;
  },

  pianta(id) {
    const p = plantOf(id); if (!p) return missing();
    const s = byId[p.species], today = dayOf(), h = healthOf(p, today), tasks = tasksOf(p, today), w = tasks.find((t) => t.type === 'water' || t.type === 'feed');
    const due = new Set(tasks.filter((t) => t.due <= today).map((t) => t.type));
    const wi = intervalOf(p, 'water', today), fe = intervalOf(p, 'feed', today);
    const acts = [...(s.hemp ? [] : ['water', 'feed']), ...(s.care.clean ? ['clean'] : []), ...(s.care.mist ? ['mist'] : []), ...(intervalOf(p, 'turn', today).days ? ['turn'] : []), 'check', 'repot'];
    const ideal = s.hemp ? phaseInfo(p) : { temp: s.care.temp, hum: [s.care.hum, 85] };
    const range = (v, lo, hi, a, b) => { const f = (x) => Math.max(0, Math.min(100, (x - a) / (b - a) * 100)); return `<div class="meter"><i style="left:${f(lo)}%;width:${f(hi) - f(lo)}%"></i>${v == null ? '' : `<b style="left:calc(${f(v)}% - 2px)"></b>`}</div>`; };
    return `<div class="hero">${cv('hero', id)}<a class="btn back" href="#serra">Serra</a></div>
<header class="name"><div><h1>${esc(nameOf(p))}</h1><i>${esc(s.latin)}</i><br><span class="mood ${h.key}">${h.label}</span><p style="margin-top:8px">${h.text}</p></div><a class="btn alt push" href="#modifica-${id}">Modifica scheda</a></header>
<div class="stack">
${h.key === 'new' ? `<section class="panel ask"><h2>Quando ha bevuto l’ultima volta?</h2><div class="row" style="margin-top:14px">${[['Oggi', 0], ['2-3 giorni fa', 3], ['Una settimana fa', 7], ['Più di 10 giorni fa', 12]].map(([t, d]) => `<button class="btn" data-act="last" data-d="${d}">${t}</button>`).join('')}</div><p style="margin-top:12px">Non lo sai? Infila un dito nel terriccio. Prima di bagnare deve asciugare: ${s.care.dry}.</p></section>` : ''}
${s.hemp ? hempPanels(p, w, today) : ''}
${p.phase === 'done' ? '' : `<section class="acts" aria-label="Registra una cura">${acts.map((t) => `<button data-act="do" data-t="${t}" class="${due.has(t) && !(w?.unknown && t === w.type) ? 'due' : ''}">${icon(t)}${TASKS[t].name}</button>`).join('')}</section>`}
${w && !w.unknown && w.due <= today ? `<section class="panel row"><p style="flex:1 1 240px">Il terriccio è ancora umido? Rimando di qualche giorno e allungo un po’ l’intervallo.</p><button class="btn alt" data-act="moist">È ancora umido</button></section>` : ''}
${p.phase === 'done' ? '' : `<section class="panel"><h2>E se non la annaffi?</h2><p class="soft" style="margin-top:4px">Trascina e guarda come cambia il disegno.</p><input type="range" id="ahead" min="0" max="${Math.min(90, Math.round(wi.days * (s.care.water[0] >= 13 ? 3 : 2.4)))}" value="0" aria-label="Giorni senza acqua"><p id="aheadText"><strong>Oggi:</strong> ${h.label.toLowerCase()}</p></section>`}
<div class="two">
${p.phase === 'done' ? '' : `<section class="panel"><h2>La sua routine</h2><ul class="list">${tasks.map((t) => `<li><span class="icon">${icon(t.type)}</span><div><strong>${TASKS[t.type].name}</strong><br><small class="soft">${t.type === 'phase' ? 'Data stimata: decide la pianta' : cap(everyText(t.type === 'feed' ? fe.days : t.days))}${t.type === 'feed' ? `, acqua ogni ${t.days}` : ''}</small></div><span class="when ${t.due < today ? 'late' : ''}">${t.unknown ? 'controlla oggi' : whenText(t.due)}</span></li>`).join('')}${fe.days ? '' : `<li><span class="icon">${icon('feed')}</span><div><strong>Concime</strong><br><small class="soft">${cap(fe.paused)}</small></div></li>`}</ul>
<p style="margin-top:8px"><small>Acqua ogni ${wi.days} giorni: si parte da ${wi.base} per ${s.hemp ? 'questa fase' : 'la specie e la stagione'}${wi.why.length ? ', poi ' + wi.why.map(([t, k]) => `${esc(t)} ${k > 0 ? '+' : '−'}${Math.abs(k)}%`).join(', ') : ''}. È una stima: prima di bagnare deve asciugare: ${s.care.dry}.</small></p></section>`}
<section class="panel"><h2>Ambiente</h2>
<div style="margin-top:14px"><strong>${p.temp == null ? 'Temperatura da misurare' : `${p.temp} °C`}</strong> <span class="soft">ideale ${ideal.temp.join('-')} °C</span>${range(p.temp, ...ideal.temp, 5, 38)}</div>
<div style="margin-top:14px"><strong>${p.hum == null ? 'Umidità da misurare' : `${p.hum}% di umidità`}</strong> <span class="soft">${s.hemp ? `ideale ${ideal.hum.join('-')}% in questa fase` : `meglio sopra il ${s.care.hum}%`}</span>${range(p.hum, ...ideal.hum, 0, 100)}</div>
<form class="row" data-form="env" style="margin-top:14px;flex-wrap:nowrap;align-items:end"><label>°C<input id="envT" inputmode="decimal" value="${p.temp ?? ''}" placeholder="21"></label><label>Umidità %<input id="envH" inputmode="decimal" value="${p.hum ?? ''}" placeholder="50"></label><button class="btn">Salva</button></form>
<p style="margin-top:16px">${s.tip}</p>${s.care.toxic ? '<p class="soft" style="margin-top:8px"><small>Tossica se ingerita: tienila lontana da bambini e animali.</small></p>' : ''}${p.note ? `<p style="margin-top:12px;white-space:pre-line">${esc(p.note)}</p>` : ''}</section></div>
<section class="panel"><h2>Diario</h2>${p.log.length ? `<ul class="list">${[...p.log].sort((a, b) => b.d - a.d).slice(0, 12).map((e) => `<li><span class="icon">${icon(e.t)}</span><div><strong>${cap(TASKS[e.t].done)}</strong><br><small class="soft">${cap(fmt(dayOf(e.d)))}${details(e)}</small></div><button class="btn alt" data-act="unlog" data-d="${e.d}" data-t="${e.t}" aria-label="Togli dal diario">Togli</button></li>`).join('')}</ul>` : '<p class="soft" style="margin-top:8px">Qui comparirà ogni cura che registri.</p>'}</section>
</div>`;
  },

  cure() {
    const today = dayOf(), now = planOf(db.plants, today, 0), plan = planOf(db.plants, today, 21).filter((t) => t.day > today);
    const days = new Map(); for (const t of plan) days.set(t.day, [...(days.get(t.day) || []), t]);
    const job = (t, live) => { const p = plantOf(t.plant); return `<div class="job"><a href="#pianta-${p.id}">${cv('mini', p.id)}<span><strong>${esc(nameOf(p))}</strong>${t.unknown ? 'Controlla il terriccio' : TASKS[t.type].name}${t.how && !t.unknown ? `, ${t.how}` : ''}${t.late ? `, <b>${whenText(today - t.late)}</b>` : ''}</span></a>${live ? (t.unknown || t.type === 'phase' || t.how ? `<a class="btn alt" style="flex:none" href="#pianta-${p.id}">Apri</a>` : `<button class="btn" data-act="quick" data-id="${p.id}" data-t="${t.type}">Fatto</button>`) : ''}</div>`; };
    return `<header class="top"><div><h1>Cure</h1><p class="soft">Oggi e le prossime tre settimane, se segui la routine.</p></div></header>
<section class="day"><h2>Oggi</h2>${now.length ? now.map((t) => job(t, 1)).join('') : '<p class="panel">Niente da fare. Goditi le foglie.</p>'}</section>
${[...days].map(([d, l]) => `<section class="day"><h2>${cap(d - today === 1 ? 'domani' : fmt(d))}</h2>${l.map((t) => job(t)).join('')}</section>`).join('')}`;
  },

  erbario() {
    const groups = [...new Set(SPECIES.filter((s) => state.kind === 'tutte' || s.kind === state.kind).map((s) => s.group))].sort((a, b) => a.localeCompare(b, 'it'));
    const k = state.kind, q = state.q.toLowerCase();
    const list = SPECIES.filter((s) => (k === 'tutte' || s.kind === k) && (!state.group || s.group === state.group) && state.need.every((n) => NEEDS[n][1](s)) && (!q || `${s.name} ${s.latin} ${s.group}`.toLowerCase().includes(q)));
    return `<header class="top"><div><h1>Erbario</h1><p class="soft">${SPECIES.length} piante illustrate. Aprine una e portala nella serra.</p></div></header>
<label>Cerca<input id="q" type="search" value="${esc(state.q)}" placeholder="Per esempio monstera, succulente, autofiorenti" autocomplete="off"></label>
<div class="seg">${[['tutte', 'Tutte'], ['casa', 'Da appartamento'], ['canapa', 'Canapa']].map(([v, t]) => `<button data-act="kind" data-v="${v}" aria-pressed="${k === v}">${t}</button>`).join('')}</div>
<div class="sift"><label>Gruppo<select id="group"><option value="">Tutti i gruppi</option>${groups.map((g) => `<option ${g === state.group ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
<div class="seg">${k === 'canapa' ? '' : Object.entries(NEEDS).map(([v, [t]]) => `<button data-act="need" data-v="${v}" aria-pressed="${state.need.includes(v)}">${t}</button>`).join('')}</div></div>
<p class="soft" aria-live="polite">${list.length === 1 ? '1 pianta' : `${list.length} piante`}</p>
<div class="grid">${list.map((s) => `<a class="plate" href="#specie-${s.id}">${cv('species', s.id)}<strong>${s.name}</strong><i>${s.group}</i></a>`).join('') || '<p>Nessuna pianta con queste caratteristiche. Prova a togliere un filtro.</p>'}</div>`;
  },

  specie(id) {
    const s = byId[id]; if (!s) return missing();
    const c = s.care;
    return `<div class="hero">${cv('species', id, 'data-live="1"')}<a class="btn back" href="#erbario">Erbario</a></div>
<header class="name"><div><h1>${s.name}</h1><i>${s.latin}</i></div><a class="btn push" href="#nuova-${id}">Aggiungi alla serra</a></header>
<div class="stack"><section class="panel"><dl class="facts">
${s.hemp ? `<div><dt>Ciclo dal seme</dt><dd>circa ${Math.round(PHASES.reduce((n, _, i) => n + phaseInfo({ species: id }, i).days, 0) / 7)} settimane</dd></div><div><dt>Acqua</dt><dd>ogni 3-4 giorni, secondo la fase</dd></div>` : `<div><dt>Acqua d’estate</dt><dd>ogni ${c.water[0]} giorni</dd></div><div><dt>Acqua d’inverno</dt><dd>ogni ${c.water[1]} giorni</dd></div>`}
<div><dt>Prima deve asciugare</dt><dd>${c.dry}</dd></div><div><dt>Luce</dt><dd>${c.light}</dd></div><div><dt>Temperatura</dt><dd>${c.temp[0]}-${c.temp[1]} °C</dd></div>
<div><dt>Umidità</dt><dd>${s.hemp ? 'dal 75% al 40%, calando' : `sopra il ${c.hum}%`}</dd></div><div><dt>Concime</dt><dd>${s.hemp ? 'una volta sì e una no, dalla crescita alla fioritura' : `ogni ${c.feed} giorni, da marzo a ottobre`}</dd></div><div><dt>Se ingerita</dt><dd>${c.toxic == null ? 'da verificare: nel dubbio, tienila lontana da bambini e animali' : c.toxic ? 'tossica' : 'non tossica'}</dd></div></dl></section>
${s.hemp ? `<section class="panel"><h2>Le fasi</h2><div class="phases">${PHASES.map((f, i) => `<div>${cv('phase', `${id}|${id}|${i}|${SPECIES.indexOf(s) % 6}`)}<strong>${f.name}</strong><small>circa ${phaseInfo({ species: id }, i).days} giorni</small></div>`).join('')}</div></section><section class="panel"><p>Prima di coltivare controlla la legge del tuo Paese. In Italia, senza autorizzazione, coltivare cannabis è in linea di principio un reato, anche in casa.</p></section>` : ''}
<section class="panel"><p>${s.tip}</p><p class="soft" style="margin-top:10px"><small>I giorni sono indicativi, per un vaso medio. L’app li adatta a vaso, luce, stagione e clima della tua pianta.</small></p></section></div>`;
  },

  nuova: (id) => (byId[id] ? form(newPlant({ species: id, light: byId[id].care.light, ...(byId[id].hemp ? { light: 'lampada', phase: 'germ', phaseStart: dayOf(), phaseLog: {} } : {}), look: db.plants.length }), true) : missing()),
  modifica: (id) => (plantOf(id) ? form(plantOf(id), false) : missing()),

  opzioni() {
    const S = db.settings, perm = 'Notification' in window ? Notification.permission : 'no', framed = window.top !== window;
    return `<header class="top"><h1>Opzioni</h1></header><div class="stack">
<section class="panel"><h2>Stile delle illustrazioni</h2><div class="styles">${Object.entries(STYLES).map(([k, v]) => `<button data-act="style" data-v="${k}" aria-pressed="${S.style === k}"><canvas data-style-demo="${k}" role="img" aria-label="Anteprima ${esc(v.name)}"></canvas>${v.name}</button>`).join('')}</div>
<label style="margin-top:14px">Prova la sete<input type="range" id="demo" min="0" max="100" value="0"></label></section>
<section class="panel"><h2>Promemoria</h2><p style="margin-top:8px">Il modo più affidabile è il calendario del telefono: scarica le cure dei prossimi 60 giorni e ti avviserà lui, anche ad app chiusa. Riscaricale quando aggiungi piante o cambi routine.</p>
<div class="row" style="margin-top:14px"><label style="width:130px">Ora<select id="hour">${Array.from({ length: 17 }, (_, i) => i + 6).map((h) => `<option value="${h}" ${h === S.hour ? 'selected' : ''}>${h}:00</option>`).join('')}</select></label><button class="btn" data-act="ics" style="align-self:end">Scarica per il calendario</button></div>
<hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><p>${perm === 'granted' ? 'Notifiche dell’app attive. Arrivano mentre l’app è aperta; su Android, se installata, anche ogni tanto in sottofondo.' : perm === 'denied' ? 'Le notifiche dell’app sono bloccate nelle impostazioni del browser.' : perm === 'no' || framed ? 'Le notifiche dell’app non sono disponibili in questa anteprima.' : 'Puoi anche attivare le notifiche dell’app, che arrivano mentre è aperta.'}</p>${perm === 'default' && !framed ? '<button class="btn alt" data-act="notify" style="margin-top:12px">Attiva le notifiche</button>' : ''}</section>
<section class="panel"><h2>I tuoi dati</h2><p style="margin-top:8px">Piante e diario restano solo su questo dispositivo. Fai una copia ogni tanto, o usala per passare a un altro telefono.</p><div class="row" style="margin-top:14px"><button class="btn" data-act="backup">Salva una copia</button><button class="btn alt" data-act="pick">Ripristina una copia</button><input type="file" id="file" accept=".json,application/json" hidden></div></section></div>`;
  },
};
const missing = () => '<header class="top"><h1>Questa pianta non c’è più</h1></header><a class="btn" href="#serra">Torna alla serra</a>';

const details = (e) => [e.ml && literText(e.ml), e.ph != null && `pH ${comma(e.ph)}`, e.ec != null && `EC ${comma(e.ec)}`, e.drain && DRAIN[e.drain][0].toLowerCase()].filter(Boolean).map((t) => `, ${t}`).join('');

function hempPanels(p, w, today) {
  const f = phaseInfo(p), i = phaseIndex(p), line = timeline(p, today), pot = (p.look ?? 0) % 6, short = (d) => dateOf(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  const strip = `<div class="phases">${line.map((x, k) => `<button data-act="phase" data-v="${x.id}" ${k === i ? 'aria-current="step"' : ''}>${cv('phase', `${p.species}|${p.id}|${k}|${pot}`)}<strong>${x.name}</strong><small>${x.day == null ? 'passata' : x.state === 'next' ? `verso il ${short(x.day)}` : `dal ${short(x.day)}`}</small></button>`).join('')}</div>`;
  if (i >= LAST) return `<section class="panel"><h2>Le fasi</h2>${strip}<p class="soft" style="margin-top:10px"><small>Hai chiuso per sbaglio? Tocca la fase in cui si trova.</small></p></section>`;
  const nextId = PHASES[i + 1]?.id || 'done', nextName = PHASES[i + 1]?.name.toLowerCase(), ripe = today >= phaseEnd(p), left = phaseEnd(p) - today;
  const type = state.mix?.id === p.id ? state.mix.type : w.type, g = guideOf(p, type, Math.max(today, w.due)), hum = f.hum.join('-');
  const head = w.unknown ? 'controlla oggi' : whenText(w.due, today);
  return `<section class="panel" id="irriga"><div class="row"><h2>Prossima irrigazione</h2><span class="when push ${w.late ? 'late' : ''}">${head}</span></div>
<div class="seg" style="margin:14px 0">${['water', 'feed'].map((t) => `<button data-act="mix" data-v="${t}" aria-pressed="${t === type}">${TASKS[t].name}</button>`).join('')}</div>
<dl class="facts"><div><dt>Quantità</dt><dd>${g.hydro ? 'fino al livello' : g.ml ? literText(g.ml) : 'da calcolare'}</dd></div><div><dt>pH dell’acqua</dt><dd>${g.ph.map(comma).join('-')}</dd></div><div><dt>Concime</dt><dd>${g.feed ? 'metà dose' : 'no'}</dd></div></dl>
${g.liters || g.hydro ? '' : '<form class="row" data-form="liters" style="margin-top:14px;align-items:end;flex-wrap:nowrap"><label style="flex:1">Quanti litri tiene il vaso?<input id="w-liters" inputmode="decimal" placeholder="11"></label><button class="btn">Calcola</button></form>'}
<p style="margin-top:14px">${type === w.type ? g.why : g.feed ? 'Il piano prevedeva solo acqua: concima solo se le foglie sono pallide.' : 'Va bene anche solo acqua: il concime slitta alla prossima.'}</p>
<ol>${g.steps.map((t) => `<li>${t}</li>`).join('')}</ol>
<form data-form="irrigate" data-type="${type}"><div class="form"><label>Acqua data, in ml<input id="w-ml" name="ml" inputmode="decimal" value="${g.ml ?? ''}" placeholder="Facoltativa"></label><label>Drenaggio<select id="w-drain" name="drain"><option value="">Non ho guardato</option>${Object.entries(DRAIN).map(([k, t]) => `<option value="${k}">${t[0]}</option>`).join('')}</select></label><label>pH misurato<input id="w-ph" name="ph" inputmode="decimal" placeholder="Facoltativo"></label><label>EC misurata, in mS/cm<input id="w-ec" name="ec" inputmode="decimal" placeholder="Facoltativa"></label></div><button class="btn" style="margin-top:16px;width:100%">${icon(type)}Registra irrigazione</button></form>
<p class="soft" style="margin-top:12px"><small>Il volume è una stima sui litri del vaso. Se mi dici com’è andato il drenaggio, correggo quello successivo.</small></p></section>
<section class="panel"><h2>${f.name}, giorno ${Math.max(1, today - p.phaseStart + 1)}</h2><p style="margin-top:6px">${f.note}</p>${strip}
<p style="margin-top:14px"><strong>${nextName ? `Pronta per la fase di ${nextName} quando:` : 'Alla fine:'}</strong> ${nextName ? f.next : 'quando la raccogli, chiudi il ciclo.'} ${ripe ? '' : `Di solito ${left === 1 ? 'manca 1 giorno' : `mancano circa ${left} giorni`}.`}</p>
<p class="soft" style="margin-top:6px">Luce ${f.light}, ${f.temp.join('-')} °C, umidità ${hum}%.</p>
<div class="row" style="margin-top:14px"><button class="btn ${ripe ? '' : 'alt'}" data-act="phase" data-v="${nextId}">${nextName ? `È passata a ${nextName}` : 'Chiudi il ciclo'}</button>${ripe ? '<button class="btn alt" data-act="notyet">Non ancora</button>' : ''}</div></section>`;
}

function form(p, fresh) {
  const s = byId[p.species], d = { ...p, ...(state.draft?.for === (fresh ? 'n' + p.species : p.id) ? state.draft.v : {}) };
  const opts = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${k}" ${String(v) === k ? 'selected' : ''}>${Array.isArray(t) ? t[0] : t}</option>`).join('');
  const f = (k, label, hint, html) => `<label>${label}${html}${hint ? `<small>${hint}</small>` : ''}</label>`;
  const inp = (k, ph, mode = 'text') => `<input id="f-${k}" name="${k}" value="${esc(d[k])}" placeholder="${ph}" inputmode="${mode}" autocomplete="off">`;
  const sel = (k, o) => `<select id="f-${k}" name="${k}">${opts(o, d[k])}</select>`;
  return `<header class="top"><div><h1>${fresh ? 'Nuova pianta' : 'Modifica scheda'}</h1><i>${s.name}</i></div></header>
<form data-form="plant" data-id="${fresh ? '' : p.id}" data-species="${p.species}" data-draft="${fresh ? 'n' + p.species : p.id}" class="stack">
<section class="panel"><h2>Chi è</h2><div class="form">${f('nick', 'Nome', 'Se vuoi dargliene uno', inp('nick', s.name))}${f('size', 'Taglia', 'Cambia anche il disegno', sel('size', SIZES))}${f('height', 'Altezza in cm', '', inp('height', 'Facoltativa', 'decimal'))}${s.hemp ? f('phase', 'Fase', '', sel('phase', { ...Object.fromEntries(PHASES.map((x) => [x.id, x.name])), done: 'Ciclo concluso' })) + f('phaseDay', 'In questa fase dal', '', `<input id="f-phaseDay" name="phaseDay" type="date" value="${esc(d.phaseDay || isoDay(p.phaseStart))}">`) : ''}</div></section>
<section class="panel"><h2>Come vive</h2><div class="form">${s.hemp ? f('potL', 'Litri del vaso', 'Servono per calcolare quanta acqua dare', inp('potL', 'Per esempio 11', 'decimal')) : f('potCm', 'Diametro del vaso in cm', 'Conta molto per l’acqua', inp('potCm', 'Per esempio 18', 'decimal'))}${f('pot', 'Materiale del vaso', '', sel('pot', POTS))}${f('medium', 'Coltivata in', '', sel('medium', MEDIA))}${f('light', 'Luce', `Per lei l’ideale è: ${s.care.light}`, sel('light', LIGHTS))}${f('room', 'Stanza', '', inp('room', 'Soggiorno'))}</div></section>
<section class="panel"><h2>Che aria tira</h2><div class="form">${f('temp', 'Temperatura in °C', 'Se hai un termometro', inp('temp', `Ideale ${s.care.temp[0]}-${s.care.temp[1]}`, 'decimal'))}${f('hum', 'Umidità in %', 'Se hai un igrometro', inp('hum', `Ideale sopra ${s.care.hum}`, 'decimal'))}</div>
<label class="tick" style="margin-top:16px"><input type="checkbox" id="f-dormant" name="dormant" ${d.dormant ? 'checked' : ''}><span>È in riposo<br><small>Meno acqua, niente concime finché non togli la spunta</small></span></label>
<label style="margin-top:16px">Note<textarea id="f-note" name="note" rows="3">${esc(d.note)}</textarea></label></section>
<div class="row"><button class="btn">${fresh ? 'Metti nella serra' : 'Salva'}</button><a class="btn alt" href="${fresh ? '#specie-' + p.species : '#pianta-' + p.id}">Annulla</a>${fresh ? '' : `<button type="button" class="btn hot push" data-act="remove" data-id="${p.id}">Togli dalla serra</button>`}</div></form>`;
}

/* ---------- stato e navigazione ---------- */
// Filtri dell'erbario: etichetta e condizione.
const NEEDS = {
  ombra: ['Poca luce', (s) => s.care.light === 'bassa'],
  sete: ['Bevono poco', (s) => !s.hemp && s.care.water[0] >= 12],
  sicure: ['Non tossiche', (s) => s.care.toxic === false],
};
const state = { mix: null, kind: 'tutte', group: '', need: [], q: '', draft: null, id: null };
function dueNow() {
  const today = dayOf();
  return db.plants.flatMap((p) => tasksOf(p, today).filter((t) => t.due <= today).map((t) => ({ ...t, plant: p.id }))).sort((a, b) => b.late - a.late);
}
function render(top) {
  const [, page = 'serra', id] = location.hash.match(/^#([a-z]+)(?:-([\w-]+))?/) || [];
  const fn = PAGES[page] || PAGES.serra;
  clearStage(); state.id = id;
  document.documentElement.dataset.style = db.settings.style;
  view.innerHTML = fn(id); paint();
  const now = $('.phases [aria-current]'); if (now) now.parentNode.scrollLeft = now.offsetLeft - now.parentNode.offsetLeft - (now.parentNode.clientWidth - now.offsetWidth) / 2;
  const tab = { pianta: 'serra', modifica: 'serra', specie: 'erbario', nuova: 'erbario' }[page] || page;
  for (const a of document.querySelectorAll('#nav a')) a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const n = dueNow().length, b = $('#badge'); b.hidden = !n; b.textContent = n;
  $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
  if (top) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
  publishPlan();
}
function commit() { save(); render(); }

let toastTimer;
function toast(text, undo) {
  const t = $('#toast'); t.textContent = text;
  if (undo) { const b = document.createElement('button'); b.textContent = 'Annulla'; b.onclick = () => { undo(); t.classList.remove('on'); }; t.append(b); }
  t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 6000);
}

// Registra una cura; il disegno la recita prima di cambiare stato.
function doCare(p, type, when = Date.now(), animate = true, extra = {}, note = '') {
  const before = { log: [...p.log], snooze: p.snooze, volK: p.volK };
  if (extra.drain) p.volK = nextVolume(p, extra.drain);
  p.log.push({ t: type, d: when, ...extra }); if (type === 'water' || type === 'feed') p.snooze = null;
  save();
  if (animate) { const y = scrollY; render(); scrollTo(0, y); play(p.id, type === 'turn' || type === 'check' || type === 'repot' ? 'other' : type, healthOf(p)); } else render();
  toast(`${nameOf(p)}: ${TASKS[type].done}. ${note}`.trim(), () => { Object.assign(p, before); commit(); });
}

// Cambio di fase, con la possibilità di tornare indietro.
function toPhase(p, id) {
  const before = structuredClone({ phase: p.phase, phaseStart: p.phaseStart, phaseLog: p.phaseLog, phaseWait: p.phaseWait ?? null }), y = scrollY;
  setPhase(p, id, dayOf()); save(); render(); scrollTo(0, y); play(p.id, 'other', healthOf(p));
  toast(id === 'done' ? 'Ciclo concluso.' : `Ora è in fase: ${phaseInfo(p).name.toLowerCase()}.`, () => { Object.assign(p, before); commit(); });
}

const ACT = {
  mix(b) { state.mix = { id: state.id, type: b.dataset.v }; const y = scrollY; render(); scrollTo(0, y); },
  phase(b) { const p = plantOf(state.id); if (b.dataset.v !== p.phase) toPhase(p, b.dataset.v); },
  notyet() { const p = plantOf(state.id), old = p.phaseWait; p.phaseWait = dayOf() + 4; const y = scrollY; commit(); scrollTo(0, y); toast('Te lo richiedo tra 4 giorni.', () => { p.phaseWait = old; commit(); }); },
  do(b) {
    const hidden = $('.hero').getBoundingClientRect().bottom < innerHeight * 0.4;
    doCare(plantOf(state.id), b.dataset.t);
    if (hidden) scrollTo({ top: 0, behavior: 'smooth' }); // la cura va in scena in alto
  },
  quick(b) { doCare(plantOf(b.dataset.id), b.dataset.t, Date.now(), false); },
  last(b) { doCare(plantOf(state.id), 'water', Date.now() - b.dataset.d * DAY, b.dataset.d === '0'); scrollTo({ top: 0, behavior: 'smooth' }); },
  moist() {
    const p = plantOf(state.id), old = { snooze: p.snooze, learn: p.learn }, every = intervalOf(p, 'water', dayOf()).days, add = Math.max(1, Math.round(every * 0.2));
    p.snooze = Date.now() + add * DAY; p.learn = Math.min(1.8, (p.learn || 1) * 1.08); commit();
    toast(`Ricontrolla tra ${plural(add, 'giorno', 'giorni')}.`, () => { Object.assign(p, old); commit(); });
  },
  unlog(b) {
    const p = plantOf(state.id), i = p.log.findIndex((e) => e.d === +b.dataset.d && e.t === b.dataset.t), [e] = p.log.splice(i, 1); commit();
    toast('Tolta dal diario.', () => { p.log.push(e); commit(); });
  },
  remove(b) {
    const i = db.plants.findIndex((p) => p.id === b.dataset.id), [p] = db.plants.splice(i, 1); save(); location.hash = '#serra';
    toast(`${nameOf(p)} non è più nella serra.`, () => { db.plants.splice(i, 0, p); commit(); });
  },
  kind(b) { state.kind = b.dataset.v; state.group = ''; if (state.kind === 'canapa') state.need = []; render(); },
  need(b) { const v = b.dataset.v; state.need = state.need.includes(v) ? state.need.filter((n) => n !== v) : [...state.need, v]; render(); },
  style(b) { db.settings.style = b.dataset.v; const y = scrollY; commit(); scrollTo(0, y); },
  async notify() { try { await Notification.requestPermission(); const r = await navigator.serviceWorker?.ready; await r?.periodicSync?.register('cure', { minInterval: 12 * 36e5 }); } catch { /* il browser non lo consente */ } render(); },
  ics() { if (db.plants.length) download('plants-life.ics', toICS(planOf(db.plants), (id) => nameOf(plantOf(id)), db.settings.hour), 'text/calendar'); else toast('La serra è vuota.'); },
  backup() { download(`plants-life-copia-${new Date().toLocaleDateString('sv')}.json`, JSON.stringify(db, null, 1), 'application/json'); },
  pick() { $('#file').click(); },
};
async function download(filename, text, type) {
  const blob = new Blob([text], { type });
  if (window.claude?.use) {
    try { const d = await window.claude.use('downloads'); if (d) return await d.save({ filename, data: blob }); } catch { return toast('File non salvato.'); }
    return toast('Da questa anteprima non si possono salvare file.');
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b); });
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'ahead') {
    const p = plantOf(state.id), n = +t.value, h = healthOf(p, dayOf(), n);
    setPose(p.id, h); $('#aheadText').innerHTML = `<strong>${n ? `Fra ${plural(n, 'giorno', 'giorni')} senz’acqua` : 'Oggi'}:</strong> ${h.label.toLowerCase()}`;
  } else if (t.id === 'demo') for (const k of Object.keys(STYLES)) setPose('demo-' + k, { droop: t.value / 100, soil: t.value / 100 });
  else if (t.id === 'q') { state.q = t.value; const at = t.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(at, at); }
  else if (t.form?.dataset.form === 'plant') state.draft = { for: t.form.dataset.draft, v: read(t.form) };
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'group') { state.group = e.target.value; render(); $('#group').focus(); }
  if (e.target.id === 'hour') { db.settings.hour = +e.target.value; save(); }
  if (e.target.id === 'file' && e.target.files[0]) {
    const old = { plants: db.plants, settings: db.settings };
    try { const d = parseBackup(await e.target.files[0].text()); d.plants = d.plants.filter((p) => byId[p.species]); if (!STYLES[d.settings.style]) d.settings.style = 'gouache'; Object.assign(db, d); commit(); toast(`Copia ripristinata: ${plural(d.plants.length, 'pianta', 'piante')}.`, () => { Object.assign(db, old); commit(); }); }
    catch { toast('Questo file non è una copia di Plants Life.'); }
  }
});
function read(f) {
  const v = Object.fromEntries(new FormData(f));
  for (const k of ['potCm', 'potL', 'temp', 'hum', 'height']) if (k in v) v[k] = num(v[k]);
  v.dormant = f.elements.dormant.checked;
  return v;
}
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target;
  if (f.dataset.form === 'env') { const p = plantOf(state.id); p.temp = num($('#envT').value); p.hum = num($('#envH').value); commit(); return toast('Ambiente aggiornato.'); }
  if (f.dataset.form === 'liters') { const p = plantOf(state.id), n = num($('#w-liters').value); if (!(n > 0)) return toast('Scrivi i litri del vaso, per esempio 11.'); p.potL = n; const y = scrollY; commit(); return scrollTo(0, y); }
  if (f.dataset.form === 'irrigate') {
    const p = plantOf(state.id), v = Object.fromEntries(new FormData(f)), x = {};
    for (const k of ['ml', 'ph', 'ec']) if (num(v[k]) != null) x[k] = num(v[k]);
    if (v.drain) x.drain = v.drain;
    const type = f.dataset.type, note = readingNote(p, x); state.mix = null;
    doCare(p, type, Date.now(), true, x, note); return scrollTo({ top: 0, behavior: 'smooth' });
  }
  const v = read(f); v.nick = v.nick.trim(); state.draft = null;
  let p = plantOf(f.dataset.id);
  if (v.phase) {
    const day = Math.min(dayOf(), v.phaseDay ? Date.parse(v.phaseDay) / DAY : dayOf()); delete v.phaseDay;
    if (p && v.phase !== p.phase) { setPhase(p, v.phase, day === p.phaseStart ? dayOf() : day); } else { v.phaseStart = day; if (!p) v.phaseLog = {}; }
  }
  if (p) Object.assign(p, v); else { p = newPlant({ species: f.dataset.species, look: db.plants.length, ...v }); db.plants.push(p); }
  save(); location.hash = '#pianta-' + p.id;
});
addEventListener('hashchange', () => render(true));

/* ---------- notifiche ---------- */
async function publishPlan() { // lascia al service worker l'elenco delle cure
  try { const c = await caches.open('plantslife-dati'); await c.put('./cure.json', new Response(JSON.stringify({ hour: db.settings.hour, list: planOf(db.plants, dayOf(), 14).map((t) => ({ at: dateOf(t.day).getTime() + db.settings.hour * 36e5, text: `${TASKS[t.type].name}: ${nameOf(plantOf(t.plant))}${t.how ? ` (${t.how})` : ''}` })) }))); } catch { /* cache non disponibile */ }
}
let shown = 0;
setInterval(async () => {
  const today = dayOf(), n = dueNow();
  if (shown === today || !n.length || new Date().getHours() < db.settings.hour || !('Notification' in window) || Notification.permission !== 'granted') return;
  shown = today; const r = await navigator.serviceWorker?.getRegistration();
  r?.showNotification('Le tue piante ti cercano', { body: n.slice(0, 5).map((t) => `${TASKS[t.type].name}: ${nameOf(plantOf(t.plant))}`).join('\n'), icon: 'icons/icon-192.png', tag: 'cure-' + today });
}, 30000);
let openDay = dayOf();
document.addEventListener('visibilitychange', () => { if (!document.hidden && dayOf() !== openDay) { openDay = dayOf(); if (!$('form[data-form=plant]')) render(); } });
if ('serviceWorker' in navigator && window.top === window && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});

window.claude?.hot?.snapshot?.(() => ({ draft: state.draft, q: state.q, kind: state.kind, group: state.group, need: state.need }));
const boot = (d) => { Object.assign(state, d || {}); render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot();
