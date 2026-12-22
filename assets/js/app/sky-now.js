// sky-now.js — the live strip in the top bar and the panel it opens.
// "Your place" is only needed for planetary hours; it stays in this browser.
import { bodyPosition, signOf, PLANET_GLYPHS, castChart } from '../core/astro.js';
import { planetaryHour, hoursTable } from '../core/planetary-hours.js';
import { moonVoidOfCourse, moonSignExit } from '../core/considerations.js';
import { moonPhase, moonLit, nextPhases, degText, fmtDay, fmtTime } from '../core/sky-facts.js';
import { R, esc, store, moonSVG, phaseName, icon } from './chrome.js';

const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
export const getPlace = () => { const p = store.get('wb:place'); return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? p : null; };
export const setPlace = p => { store.set('wb:place', p); document.dispatchEvent(new CustomEvent('wb:place', { detail: p })); };
// First visit: the clock's time zone names a big town, a better guess than none.
export async function guessPlace() {
  const old = getPlace(); if (old?.timeZone) return;
  if (old) { const { nearestTown } = await import('../core/cities.js'), c = await nearestTown(old.lat, old.lon); if (c?.timeZone) store.set('wb:place', { ...old, timeZone: c.timeZone }); return; }
  const { loadCities } = await import('../core/cities.js'), z = zone(), tail = z.split('/').pop().replace(/_/g, ' '), all = await loadCities(), c = all.find(x => x.timeZone === z && x.name === tail) || all.find(x => x.timeZone === z);
  if (c && !getPlace()) setPlace({ name: c.name, lat: c.lat, lon: c.lon, timeZone: z, guess: true, zone: true });
}
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function skyNow(at = new Date()) {
  const place = getPlace(), out = { at, moon: { phase: moonPhase(at), lit: moonLit(at), sign: signOf(bodyPosition('Moon', at).lon).name }, place, hour: null };
  if (place) out.hour = planetaryHour(at, place.lat, place.lon, { timeZone: zone() });
  return out;
}

export function sheet(title, html, { cls = '', hue = '' } = {}) {
  const d = document.createElement('dialog'); d.className = 'sheet ' + cls; if (hue) d.dataset.hue = hue; d.setAttribute('aria-label', title);
  d.innerHTML = `<div class="sheet-hd"><h2>${esc(title)}</h2><button class="tb-btn" type="button" aria-label="Close">${icon('close')}</button></div><div class="sheet-bd">${html}</div>`;
  document.body.append(d); d.querySelector('.sheet-hd button').onclick = () => d.close();
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); });
  d.showModal(); return d;
}

export async function placePicker(host, onSet) {
  const { cityField } = await import('./me.js'), p = getPlace();
  cityField(host, { label: 'Where are you?', near: true, value: p ? { label: p.name, lat: p.lat, lon: p.lon } : null, onPick: c => { setPlace({ name: c.name, lat: c.lat, lon: c.lon, timeZone: c.timeZone }); onSet?.(); } });
}

export function openSky(onChange) {
  const n = skyNow(), t = n.at;
  const chart = castChart(t, n.place?.lat ?? 51.48, n.place?.lon ?? 0), exitAt = moonSignExit(chart), voc = moonVoidOfCourse(chart);
  const ph = nextPhases(t, 2);
  const d = sheet('The sky now', `
    <div class="sky-top">${moonSVG(n.moon.phase, 92)}<div><b class="sky-name">${phaseName(n.moon.phase)}</b><p>${Math.round(n.moon.lit * 100)}% lit, in ${n.moon.sign}</p><p class="muted">${ph[0].name} ${fmtDay(ph[0].date)}, ${fmtTime(ph[0].date)}</p></div></div>
    <p>${voc ? `The Moon is “void”: it meets no other planet until it changes sign on ${fmtDay(exitAt)} at ${fmtTime(exitAt)}. Lilly would wait before starting anything new.` : `The Moon still meets another planet before it leaves ${n.moon.sign} on ${fmtDay(exitAt)} at ${fmtTime(exitAt)}.`}</p>
    <ul class="sky-list">${BODIES.map(b => { const p = bodyPosition(b, t); return `<li><button type="button" data-p="${b}" style="--c:var(--chart-body-${b.toLowerCase()})"><i>${PLANET_GLYPHS[b]}</i><b>${b}</b><span>${degText(p.lon)}${p.retrograde ? ', backward' : ''}</span></button></li>`; }).join('')}</ul>
    <h3>Planetary hour</h3><div class="sky-hours"></div><div class="sky-place"></div>`);
  const hours = () => {
    const pl = getPlace(), h = d.querySelector('.sky-hours'); if (!pl) { h.innerHTML = '<p class="muted">Set your place to see which planet rules this hour.</p>'; return; }
    const now = planetaryHour(t, pl.lat, pl.lon, { timeZone: zone() }), tab = hoursTable(t, pl.lat, pl.lon, { timeZone: zone() }), next = (tab?.rows || []).filter(r => +r.start > +t).slice(0, 4);
    h.innerHTML = now ? `<p>Now the hour of <b>${now.ruler}</b>, on the day of <b>${now.dayRuler}</b>.</p>${next.length ? `<p class="muted">Then ${next.map(r => `${r.ruler} ${fmtTime(r.start)}`).join(', ')}.</p>` : ''}<p><a href="${R('pages/book1/planetary-hours.html')}">All hours today</a></p>` : '<p class="muted">The Sun does not rise and set here today, so there are no planetary hours.</p>';
  };
  hours(); placePicker(d.querySelector('.sky-place'), () => { hours(); onChange?.(); });
  d.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { const m = await import('./planet-card.js'); d.close(); m.openPlanet(b.dataset.p); });
}
