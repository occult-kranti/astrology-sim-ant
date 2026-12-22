// easy-place.js — turns "latitude, longitude, UTC offset" into "type a town".
// The page's own boxes stay where its code expects them; they move into a fold
// and are filled for you, with the clock offset that town used on that date.
import { cityField } from './me.js';
import { cityLabel, nearestTown } from '../core/cities.js';
import { resolveZonedTime } from '../core/time.js';

const $ = id => document.getElementById(id);
// the box with its label: a .field, a label round it, a cell of its own, or both parts gathered up
const wrap = el => { const w = el.closest('.field') || el.closest('label'); if (w) return w; const p = el.parentElement, l = el.id && document.querySelector(`label[for="${el.id}"]`); if (p.querySelectorAll('input,select,textarea,button').length === 1 && p.children.length < 5 && !p.matches('form,fieldset')) return p; if (!l) return el; const d = document.createElement('div'); d.className = 'field'; el.before(d); d.append(l, el); return d; };
const fire = els => { for (const e of els) if (e) for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); };

export function easyPlaces(root) {
  for (const lat of root.querySelectorAll('input[id$="-lat"]:not([type="hidden"])')) {
    const pre = lat.id.slice(0, -4), lon = $(pre + '-lon'); if (!lon || lat.dataset.easy || lat.closest('.mp,[hidden] .mp') || lat.type === 'hidden') continue;
    lat.dataset.easy = '1';
    const place = [$(pre + '-city'), $(pre + '-place')].find(e => e?.tagName === 'SELECT'), off = $(pre + '-offset') || $(pre + '-off'), zone = $(pre + '-zone'), date = $(pre + '-date'), time = $(pre + '-time');
    const first = place && !place.closest('details') ? place : lat, host = document.createElement('div'); host.className = 'field ep';
    let zoneName = null;
    const clock = () => { if (off && zoneName && date?.value && time?.value) try { const h = resolveZonedTime(date.value, time.value, zoneName, { disambiguation: 'earlier' }).offsetHours; if (+off.value !== h) { off.value = h; return true; } } catch { /* a skipped hour: the offset stays */ } return false; };
    let fold = lat.closest('details');
    // a fold that holds the whole form is not a fold for coordinates: the town goes inside it, above the numbers
    const pair = fold?.querySelector('form') ? wrap(lat).parentElement : null;
    const anchor = pair ? (pair.tagName !== 'FIELDSET' && pair.contains(lon) && pair.querySelectorAll('input,select').length === 2 ? pair : wrap(lat)) : fold && !(place && !place.closest('details')) ? fold : wrap(first); anchor.before(host);
    const box = cityField(host, { label: 'Town or city', onPick: c => { lat.value = c.lat; lon.value = c.lon; zoneName = c.timeZone; if (zone) { if (zone.tagName === 'SELECT' && ![...zone.options].some(o => o.value === zoneName)) zone.add(new Option(zoneName, zoneName)); zone.value = zoneName; } clock(); if (place) { const o = [...place.options].find(x => /other|custom|manual|preset|^$|—/i.test(x.value + x.textContent)); if (o) place.value = o.value; } fire([lat, lon, off, zone]); } });
    if (!fold) { fold = document.createElement('details'); fold.className = 'ep-fold'; fold.innerHTML = '<summary>Exact coordinates and time zone</summary><div class="field-row"></div>'; const row = host.closest('.field-row, .grid, form, .calc') || host.parentElement; (row === host.parentElement && !row.matches('form,.calc') ? row : host).after(fold); }
    const inner = fold.querySelector('.field-row, .atlas-fields') || fold;
    for (const e of [place, lat, lon, off, zone]) if (e && !fold.contains(e) && e.type !== 'hidden') inner.append(wrap(e));
    const name = async () => { const a = +lat.value, o = +lon.value; if (lat.value === '' || !Number.isFinite(a) || !Number.isFinite(o)) { box.value = null; zoneName = null; return; } const c = await nearestTown(a, o); if (!c || lat.value === '' || +lat.value !== a || +lon.value !== o) return; box.value = { label: c.km < 25 ? cityLabel(c) : `Near ${cityLabel(c)}`, lat: a, lon: o }; zoneName = c.km < 60 ? c.timeZone : null; };
    name(); for (const e of [lat, lon]) e.addEventListener('change', () => { if (document.activeElement === e) name(); });
    lat.addEventListener('wb:sync', name); place?.addEventListener('change', () => setTimeout(name));
    for (const e of [date, time]) e?.addEventListener('change', () => { if (clock()) fire([off]); }, true);
  }
}
// A required box may be inside a closed fold. The browser cannot show its
// message there and quietly refuses to send the form, so open the fold first.
export function openInvalid(root) {
  root.addEventListener('invalid', e => { for (let d = e.target.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true; }, true);
}
export function watchPlaces(root) {
  easyPlaces(root); let due = 0; const ob = new MutationObserver(() => { clearTimeout(due); due = setTimeout(() => easyPlaces(root), 80); });
  ob.observe(root, { childList: true, subtree: true }); setTimeout(() => ob.disconnect(), 12000);
}
