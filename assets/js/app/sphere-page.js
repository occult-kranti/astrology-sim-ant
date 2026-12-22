// sphere-page.js — any moment, any place, as a globe and as a flat chart.
import { mountChrome, CITIES } from './shared.js';
import { castChart, PLANET_GLYPHS, SIGN_GLYPHS, signOf } from '../core/astro.js';
import { allAspects } from '../core/aspects.js';
import { essentialDignity, accidentalDignity } from '../core/dignities.js';
import { renderChart } from '../core/chart.js';
import { degText, fmtDay, fmtTime } from '../core/sky-facts.js';
import { downloadSVG, listPersons } from './state.js';
import { getPlace } from './sky-now.js';
import { esc, R, store } from './chrome.js';
import { openPlanet, strengthWord } from './planet-card.js';
import { openSign } from './sign-card.js';

mountChrome('sphere');
const $ = id => document.getElementById(id), pad = n => String(n).padStart(2, '0'), NUM = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
let chart, asp, api, off = 0, run = 0;
$('sp-city').innerHTML = '<option value="">Other place</option>' + CITIES.map((c, i) => `<option value="${i}">${esc(c[0])}</option>`).join('');
const localNow = () => { const d = new Date(); $('sp-date').value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; $('sp-time').value = `${pad(d.getHours())}:${pad(d.getMinutes())}`; $('sp-off').value = -d.getTimezoneOffset() / 60; };
localNow(); { const p = getPlace(), i = p ? CITIES.findIndex(c => c[0] === p.name) : -1; if (p) { $('sp-lat').value = p.lat.toFixed(4); $('sp-lon').value = p.lon.toFixed(4); if (i >= 0) $('sp-city').value = i; } }
$('sp-city').onchange = e => { const c = CITIES[e.target.value]; if (c) { $('sp-lat').value = c[1]; $('sp-lon').value = c[2]; $('sp-off').value = c[3]; } cast(); };
{ const people = listPersons?.() || []; if (people.length) { $('sp-who-wrap').hidden = false; $('sp-who').innerHTML = '<option value="">Choose a saved birth</option>' + people.map((p, i) => `<option value="${i}">${esc(p.name || 'Saved birth')}</option>`).join(''); $('sp-who').onchange = e => { const p = people[e.target.value]; if (!p) return; const f = p.fields || p; for (const [id, ks] of [['sp-date', ['bdate', 'date']], ['sp-time', ['btime', 'time']], ['sp-lat', ['blat', 'lat', 'latitude']], ['sp-lon', ['blon', 'lon', 'longitude']], ['sp-off', ['boffset', 'offset', 'off']]]) for (const k of ks) if (f[k] !== undefined && f[k] !== '') $(id).value = f[k]; $('sp-city').value = ''; $('sp-lat').dispatchEvent(new Event('wb:sync')); cast(); }; } }

function read() {
  const [y, m, d] = $('sp-date').value.split('-').map(Number), [h, mi] = $('sp-time').value.split(':').map(Number), lat = +$('sp-lat').value, lon = +$('sp-lon').value, o = +$('sp-off').value;
  if (!y || !Number.isFinite(h) || !(Math.abs(lat) <= 89.5) || !(Math.abs(lon) <= 180) || !(Math.abs(o) <= 15)) return null;
  const t = new Date(Date.UTC(2000, m - 1, d, h, mi)); t.setUTCFullYear(y); return { date: new Date(+t - o * 36e5), lat, lon, sys: $('sp-sys').value };
}
async function cast() {
  const f = read(); $('sp-err').textContent = f ? '' : 'Check the date, time and place. Latitude goes to 89.5 at most.'; if (!f) return;
  off = 0; $('sp-scrub').value = 0; chart = castChart(f.date, f.lat, f.lon, f.sys); asp = allAspects(chart.planets);
  const flat = store.get('wb:dim') === 'flat'; $('sp-3d').setAttribute('aria-pressed', String(!flat)); $('sp-2d').setAttribute('aria-pressed', String(flat));
  renderChart($('sp-flat'), chart, asp, { size: 640 }).dataset.dim = '1'; tables(); 
  if (flat) { api?.destroy(); api = null; $('sp-stage').hidden = true; $('sp-flat').hidden = false; }
  else { try { const [{ buildSphere }, s] = await Promise.all([import('./three/sphere.js'), import('./three/stage.js')]); if (!s.hasWebGL()) throw 0; $('sp-stage').hidden = false; $('sp-flat').hidden = true; api?.destroy(); api = buildSphere($('sp-stage'), chart, asp, { onPick: n => openPlanet(n, chart), onSign: openSign, dist: innerWidth < 760 ? 4.4 : 3.9 }); toggles(); } catch { store.set('wb:dim', 'flat'); $('sp-stage').hidden = true; $('sp-flat').hidden = false; $('sp-err').textContent = 'This browser can’t draw in 3D, so here is the flat chart.'; } }
}
function tables() {
  $('sp-title').textContent = `${signOf(chart.asc).name} rising, ${chart.isDay ? 'by day' : 'by night'}`;
  $('sp-planets').innerHTML = `<thead><tr><th>Planet</th><th>Place</th><th>House</th><th>Dignity</th><th>In all</th></tr></thead><tbody>${['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(n => { const p = chart.planets[n], e = essentialDignity(n, p.lon, chart.isDay), a = accidentalDignity(n, chart); return `<tr><th scope="row"><button type="button" class="lk" data-p="${n}" style="--c:var(--chart-body-${n.toLowerCase()})"><i>${PLANET_GLYPHS[n]}</i> ${n}</button></th><td>${degText(p.lon)}${p.retrograde ? ' <span class="muted">backward</span>' : ''}</td><td>${p.house}</td><td>${NUM(e.total)}</td><td><b>${NUM(e.total + a.total)}</b></td></tr>`; }).join('')}</tbody>`;
  $('sp-planets').onclick = e => { const b = e.target.closest('[data-p]'); if (b) openPlanet(b.dataset.p, chart); };
  const seven = new Set(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']);
  $('sp-aspects').innerHTML = asp.filter(a => seven.has(a.from) && seven.has(a.to)).sort((a, b) => a.orb - b.orb).map(a => `<li><i style="background:var(--chart-aspect-${a.aspect.toLowerCase()})"></i>${a.from} ${{ Conjunction: 'meets', Sextile: 'sextile', Square: 'square', Trine: 'trine', Opposition: 'opposite' }[a.aspect]} ${a.to} <span class="muted">${a.orb.toFixed(1)}° ${a.applying ? 'and closing' : 'and parting'}</span></li>`).join('') || '<li>No aspect in orb.</li>';
  const iso = chart.date.toISOString(); $('sp-links').innerHTML = [[`pages/calendar-compare.html?at=${encodeURIComponent(iso)}&lat=${chart.latitude}&lon=${chart.longitude}&zone=UTC&system=${$('sp-sys').value}`, 'This moment in every calendar'], ['pages/workbench.html', 'Every calculation'], ['pages/book2/horary.html', 'Ask a question of it'], ['pages/transits.html', 'Transits to a birth'], ['pages/astrocartography.html', 'Lines on Earth'], ['pages/vedic/index.html', 'The Indian chart']].map(([h, t]) => `<a class="chiplink" href="${R(h)}">${t}</a>`).join('');
}
const TOG = [['stars', 'Stars', true], ['figures', 'Figures', true], ['names', 'Names', false], ['houses', 'Houses', true], ['aspects', 'Aspects', true]];
function toggles() { $('sp-tog').querySelectorAll('button').forEach(b => { const on = b.getAttribute('aria-pressed') === 'true', d = TOG.find(t => t[0] === b.dataset.t)[2]; if (on !== d) api?.show(b.dataset.t, on); }); }
$('sp-tog').innerHTML = TOG.map(([k, l, on]) => `<button type="button" data-t="${k}" aria-pressed="${on}">${l}</button>`).join('');
$('sp-tog').onclick = e => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); api?.show(b.dataset.t, on); };
const step = () => { const t = new Date(+chart.date + off * 60000), c = castChart(t, chart.latitude, chart.longitude, $('sp-sys').value); $('sp-clock').textContent = off ? `${off > 0 ? '+' : '−'}${Math.floor(Math.abs(off) / 60)} h ${pad(Math.abs(off) % 60)}` : 'At your moment'; if (off) api?.setTime(t, c.planets, allAspects(c.planets)); else api?.reset(); };
$('sp-scrub').oninput = e => { off = +e.target.value; step(); };
$('sp-run').onclick = e => { run = !run; e.target.textContent = run ? 'Stop' : 'Run the day'; let last = 0; const go = t => { if (!run) return; requestAnimationFrame(go); if (t - last < 66) return; last = t; off = off >= 1440 ? 0 : off + 5; $('sp-scrub').value = off; step(); }; if (run) go(0); };
$('sp-inside').onclick = e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', String(on)); api?.inside(on); };
$('sp-3d').onclick = () => { store.set('wb:dim', '3d'); cast(); }; $('sp-2d').onclick = () => { store.set('wb:dim', 'flat'); cast(); };
$('sp-form').onsubmit = e => { e.preventDefault(); cast(); }; $('sp-form').onchange = e => { if (e.target.id !== 'sp-city' && e.target.id !== 'sp-who') cast(); }; $('sp-now').onclick = () => { localNow(); cast(); };
$('sp-save').onclick = () => { const s = $('sp-flat').querySelector('svg'); if (s) downloadSVG(s, `chart-${$('sp-date').value}.svg`); };
cast();
