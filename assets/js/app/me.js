// me.js — one birthday, typed once. Every tool that needs a birth fills itself
// from here. It is kept in this browser (localStorage) and is never sent.
import { cityLabel, searchCities, nearestTown } from '../core/cities.js';
import { resolveZonedTime } from '../core/time.js';
import { R, esc, store, icon } from './chrome.js';
import { listPersons, savePerson } from './state.js';

const KEY = 'wb:me';
export function getMe() { const m = store.get(KEY); return m && /^\d{4}-\d\d-\d\d$/.test(m.date) && Number.isFinite(m.lat) && Number.isFinite(m.lon) && Number.isFinite(m.offset) ? m : null; }
export function clearMe() { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } document.dispatchEvent(new CustomEvent('wb:me', { detail: null })); }
export function setMe(m) {
  store.set(KEY, m);
  savePerson({ name: m.name || 'Me', bdate: m.date, btime: m.time, boffset: String(m.offset), blat: String(m.lat), blon: String(m.lon) });
  document.dispatchEvent(new CustomEvent('wb:me', { detail: m }));
}
export const birthInstant = m => new Date(Date.parse(`${m.date}T${m.time || '12:00'}:00Z`) - m.offset * 36e5);

// ---- a city box: type, pick, done. Used here and by the moment picker.
let n = 0;
export function cityField(host, { label = 'Town or city', value = null, onPick = () => {}, near = false } = {}) {
  const id = `cf${++n}`; let hits = [], at = -1, picked = value, turn = 0;
  host.classList.add('cf'); host.innerHTML = `<label for="${id}">${esc(label)}</label><div class="cf-b"><input id="${id}" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}l" autocomplete="off" spellcheck="false" placeholder="Start typing a name" value="${esc(value?.label || '')}"><ul id="${id}l" role="listbox" hidden></ul></div>${near ? '<button type="button" class="cf-near lk">Use where I am now</button>' : ''}<p class="cf-say" role="status" hidden></p>`;
  const inp = host.querySelector('input'), ul = host.querySelector('ul'), say = host.querySelector('.cf-say');
  const tell = t => { say.textContent = t; say.hidden = !t; }, shut = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); at = -1; };
  const pick = c => { picked = { label: cityLabel(c), name: c.name, lat: c.lat, lon: c.lon, timeZone: c.timeZone }; inp.value = picked.label; inp.setCustomValidity(''); shut(); tell(''); onPick(picked); };
  const mark = i => { at = i; [...ul.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === i))); if (i >= 0) { inp.setAttribute('aria-activedescendant', ul.children[i].id); ul.children[i].scrollIntoView({ block: 'nearest' }); } };
  const run = async () => { const my = ++turn, q = inp.value; hits = await searchCities(q); if (my !== turn) return; ul.innerHTML = hits.map((c, i) => `<li id="${id}o${i}" role="option" aria-selected="false" data-i="${i}">${esc(cityLabel(c))}</li>`).join(''); ul.hidden = !hits.length; inp.setAttribute('aria-expanded', String(!!hits.length)); at = -1; tell(q.trim().length > 2 && !hits.length ? 'That town isn’t in the list. A bigger town nearby works just as well.' : ''); };
  inp.oninput = () => { picked = null; run(); };
  inp.onkeydown = e => { if (e.key === 'ArrowDown' && !ul.hidden) { e.preventDefault(); mark(Math.min(at + 1, hits.length - 1)); } else if (e.key === 'ArrowUp' && !ul.hidden) { e.preventDefault(); mark(Math.max(at - 1, 0)); } else if (e.key === 'Enter' && !ul.hidden && hits.length) { e.preventDefault(); pick(hits[Math.max(0, at)]); } else if (e.key === 'Escape' && !ul.hidden) { e.preventDefault(); e.stopPropagation(); shut(); } };
  inp.onblur = () => setTimeout(() => { if (!picked && hits.length && inp.value.trim() && !ul.hidden) pick(hits[0]); shut(); }, 120);
  ul.onpointerdown = e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); pick(hits[+li.dataset.i]); } };
  if (near) host.querySelector('.cf-near').onclick = async () => { tell('Asking your device…'); try { const { useMyLocation } = await import('./location.js'), g = await useMyLocation(), c = await nearestTown(g.lat, g.lon); pick({ ...c, lat: +g.lat.toFixed(3), lon: +g.lon.toFixed(3) }); } catch { tell('Your device didn’t share a place. Type a town instead.'); } };
  return { get value() { return picked; }, set value(v) { picked = v; inp.value = v?.label || ''; }, input: inp, tell };
}

// ---- the birthday form, on its own in a sheet or set into a page
export function birthForm(host, { onDone = () => {}, button = 'Show my chart', old = getMe(), other = false } = {}) {
  if (other) old = null;
  host.innerHTML = `<form class="bf" novalidate>
    ${other ? '<div class="field"><label for="bf-w">Name</label><input id="bf-w" type="text" autocomplete="off" required></div>' : ''}
    <div class="bf-two"><div class="field"><label for="bf-d">Born on</label><input id="bf-d" type="date" min="1800-01-01" max="${new Date().toISOString().slice(0, 10)}" required value="${esc(old?.date || '')}"></div>
    <div class="field"><label for="bf-t">At this time</label><input id="bf-t" type="time" value="${esc(old?.timeKnown === false ? '' : old?.time || '')}"></div></div>
    <label class="bf-no"><input id="bf-n" type="checkbox"${old?.timeKnown === false ? ' checked' : ''}> I don’t know the time</label>
    <div class="field" id="bf-c"></div>
    <p class="bf-er" role="alert" hidden></p>
    <p class="bf-go"><button type="submit" class="btn">${esc(button)}</button></p></form>`;
  const $ = s => host.querySelector(s), er = t => { const e = $('.bf-er'); e.textContent = t; e.hidden = !t; };
  const city = cityField($('#bf-c'), { label: 'In this town', value: old ? { label: old.place, lat: old.lat, lon: old.lon, timeZone: old.timeZone } : null });
  const no = () => { $('#bf-t').disabled = $('#bf-n').checked; }; $('#bf-n').onchange = no; no();
  $('form').onsubmit = e => { e.preventDefault(); er(''); const date = $('#bf-d').value, known = !$('#bf-n').checked, time = known ? $('#bf-t').value : '12:00', c = city.value;
    if (!date) { er('Please pick the date.'); return $('#bf-d').focus(); } if (!time) { er('Please add the time, or tick that you don’t know it.'); return $('#bf-t').focus(); } if (!c) { er('Please pick a town from the list.'); return city.input.focus(); }
    let r; try { r = resolveZonedTime(date, time, c.timeZone, { disambiguation: 'earlier' }); } catch { er('The clocks changed that night and this time was skipped. Try an hour later.'); return; }
    const m = { ...(old || {}), date, time, timeKnown: known, place: c.label, lat: c.lat, lon: c.lon, timeZone: c.timeZone, offset: r.offsetHours };
    if (other) { m.name = $('#bf-w').value.trim() || 'Someone'; savePerson({ name: m.name, bdate: m.date, btime: m.time, boffset: String(m.offset), blat: String(m.lat), blon: String(m.lon) }); return onDone(m); }
    setMe(m);
    if (!store.get('wb:place')) store.set('wb:place', { name: c.name || c.label, lat: c.lat, lon: c.lon, timeZone: c.timeZone }); onDone(m); };
  return { focus: () => $('#bf-d').focus() };
}

export async function openMe() {
  const { sheet, getPlace, setPlace } = await import('./sky-now.js'), me = getMe(), p = getPlace(), others = listPersons().length;
  const d = sheet('You', `<p>Type your birthday once and every tool here fills itself in. It stays in this browser; nothing is sent.</p><div id="me-b"></div><h3>Where you live now</h3><p class="muted">For sunrise and the planetary hours.</p><div id="me-p"></div>${me ? `<p class="bf-go"><a class="chiplink" href="${R('pages/my-chart.html')}">My chart</a> <a class="chiplink" href="${R('pages/transits.html')}">Today against my chart</a> <button type="button" class="chiplink" id="me-x">Forget my birthday</button></p>` : ''}${others > 1 ? `<p class="muted">${others} people are saved here. You’ll find them in each tool.</p>` : ''}`, { hue: 'you' });
  birthForm(d.querySelector('#me-b'), { button: me ? 'Save' : 'Save and show my chart', onDone: () => { d.close(); if (!me) location.href = R('pages/my-chart.html'); } });
  cityField(d.querySelector('#me-p'), { label: 'Town or city', near: true, value: p ? { label: p.name, lat: p.lat, lon: p.lon } : null, onPick: c => setPlace({ name: c.name, lat: c.lat, lon: c.lon }) });
  const x = d.querySelector('#me-x'); if (x) x.onclick = () => { clearMe(); d.close(); };
}
export { icon };
