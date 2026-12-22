// home.js — the front page: the sky over your town as an engraved chart, four
// things worth knowing today, your chart, and the eight rooms.
import { mountChrome } from './shared.js';
import { castChart, PLANET_GLYPHS, signOf } from '../core/astro.js';
import { allAspects } from '../core/aspects.js';
import { renderChart } from '../core/chart.js';
import { nextPhases, eventsBetween, fmtDay, fmtTime, moonPhase, moonLit } from '../core/sky-facts.js';
import { planetaryHour } from '../core/planetary-hours.js';
import { planetDisc, dayArc } from '../core/disc.js';
import { lonColor } from '../core/hue.js';
import { artById } from '../core/data/art-credits.js';
import { GROUPS } from '../core/data/atlas-map.js';
import { R, esc, store, phaseName, moonSVG } from './chrome.js';
import { getPlace } from './sky-now.js';
import { getMe, birthInstant, birthForm } from './me.js';

mountChrome('home');
const $ = id => document.getElementById(id), SEVEN = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const place = () => getPlace() || { name: 'Greenwich', lat: 51.48, lon: 0, guess: true };
const card = async (n, c) => (await import('./planet-card.js')).openPlanet(n, c);
let api = null, off = 0, playing = 0, base = new Date(), chart = null;
const at = () => new Date(+base + off * 60000), cast = d => { const p = place(); return castChart(d, p.lat, p.lon); };
const town = p => p.name.replace(/^near /i, '').replace(/,.*$/, '');
// Times are the chosen town's own, wherever the device is.
const zoneOf = p => { try { new Intl.DateTimeFormat('en', { timeZone: p.timeZone }); return p.timeZone || undefined; } catch { return undefined; } };
const clock = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: zoneOf(place()) });
const dayOf = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: zoneOf(place()) });
const the = n => n === 'Sun' || n === 'Moon' ? 'the ' + n : n;
const list = a => a.join(', ').replace(/, ([^,]*)$/, ' and $1');

function words() {
  const d = at(), p = place(), up = SEVEN.slice(2).filter(n => chart.planets[n].house >= 7), sun = chart.planets.Sun.house >= 7;
  $('hm-when').textContent = `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', timeZone: zoneOf(p) })}, ${clock(d)}`;
  $('hm-title').textContent = p.guess && !p.zone ? 'The sky, now' : `The sky over ${town(p)}`;
  $('hm-say').textContent = `${sun ? 'The Sun is up' : 'It’s night'}, and ${signOf(chart.asc).name} is rising in the east. ${up.length ? `${list(up)} ${up.length === 1 ? 'is' : 'are'} above the horizon${sun ? ', hidden by daylight' : ''}.` : 'No planet is above the horizon.'}`;
  $('hm-place').textContent = p.guess ? `Not in ${town(p)}?` : 'Change town';
  $('hm-off').textContent = off === 0 ? 'Now' : `${Math.floor(Math.abs(off) / 60)} h ${String(Math.abs(off) % 60).padStart(2, '0')} min ${off < 0 ? 'back' : 'on'}`;
}
async function sky3d() {
  const host = $('hm-stage'), b = $('hm-dim');
  try {
    b.disabled = true; const [{ buildSphere }, s] = await Promise.all([import('./three/sphere.js'), import('./three/stage.js')]); if (!s.hasWebGL()) throw 0;
    host.hidden = false; $('hm-flat').hidden = true; $('hm-in').hidden = false; b.textContent = 'Lay it flat'; b.setAttribute('aria-pressed', 'true');
    api = buildSphere(host, chart, allAspects(chart.planets), { onPick: n => card(n, chart), onSign: async i => (await import('./sign-card.js')).openSign(i), dist: 4.72 }); host.classList.add('is-live');
  } catch { flat(); } finally { b.disabled = false; }
}
function flat() {
  api?.destroy(); api = null; $('hm-stage').hidden = true; $('hm-in').hidden = true; $('hm-flat').hidden = false; $('hm-dim').textContent = 'Turn it in 3D'; $('hm-dim').setAttribute('aria-pressed', 'false');
  renderChart($('hm-flat'), chart, allAspects(chart.planets), { size: innerWidth < 700 ? 440 : 640, onPlanetClick: n => card(n, chart) }).dataset.dim = '1';
}
$('hm-dim').onclick = () => { const deep = !api; store.set('wb:home', deep ? '3d' : 'flat'); if (deep) sky3d(); else flat(); };
const step = () => { chart = cast(at()); if (api) api.setTime(at(), chart.planets, allAspects(chart.planets), { withHouses: off === 0 }); else flat(); words(); };
$('hm-time').oninput = e => { off = +e.target.value; step(); };
$('hm-play').onclick = e => { playing = !playing; e.target.textContent = playing ? 'Stop' : 'Play the day'; e.target.setAttribute('aria-pressed', String(!!playing)); let last = 0; const go = t => { if (!playing) return; requestAnimationFrame(go); if (t - last < 66 || document.hidden) return; last = t; off = off >= 720 ? -720 : off + 6; $('hm-time').value = off; step(); }; if (playing) go(0); };
$('hm-in').onclick = e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', String(on)); e.target.textContent = on ? 'Step back out' : 'Stand inside it'; api?.inside(on); };

// ---- four things worth knowing today, each with its own small drawing
function facts() {
  const t = new Date(), p = place(), a = moonPhase(t), ph = nextPhases(t, 2), next = ph.find(x => x.quarter % 2 === 0) || ph[0], moon = cast(t).planets.Moon, zone = zoneOf(p) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  let h = null; try { h = planetaryHour(t, p.lat, p.lon, { timeZone: zone }); } catch { /* the Sun may not rise there today */ }
  const now = cast(t), rul = h && now.planets[h.ruler], end = h && new Date((() => { const day = h.isNight ? [h.sunset, h.nextSunrise] : [h.sunrise, h.sunset], k = h.isNight ? h.hourNumber - 13 : h.hourNumber - 1; return +day[0] + (day[1] - day[0]) * (Math.max(0, k) + 1) / 12; })());
  const rise = h && (+h.sunset < +t && h.nextSunrise ? h.nextSunrise : h.sunrise);
  $('hm-facts').innerHTML = `
   <button type="button" data-go="moon"><span class="hf-a">${moonSVG(a, 132)}</span><b>${phaseName(a)}</b><span>In ${signOf(moon.lon).name}, ${Math.round(moonLit(t) * 100)}% lit. ${next.name.replace('Full Moon', 'Full').replace('New Moon', 'New')} ${dayOf(next.date)} at ${clock(next.date)}.</span></button>
   ${h ? `<a href="${R('pages/today.html')}"><span class="hf-a">${dayArc(+h.sunrise, +h.sunset, +t)}</span><b>${+t < +h.sunrise || +t > +h.sunset ? `Sunrise ${clock(rise)}` : `Sunset ${clock(h.sunset)}`}</b><span>${(m => `${Math.floor(m / 60)} hours ${m % 60} minutes of daylight${` in ${town(p)}`}.`)(Math.round((h.sunset - h.sunrise) / 6e4))}</span></a>
   <a href="${R('pages/book1/planetary-hours.html')}"><span class="hf-a">${planetDisc(h.ruler, rul.lon, 132)}</span><b>The hour of ${the(h.ruler)}</b><span>Until ${clock(end)}, on ${the(h.dayRuler)}’s day. An old way to share out the day.</span></a>` : ''}
   <div class="hf-d"><span class="hf-a"><ol id="hm-dates"></ol></span><b>Coming up</b><span><a href="${R('pages/calendar-wheel.html')}">Open the calendar</a></span></div>`;
  $('hm-facts').querySelector('[data-go]').onclick = async () => (await import('./sky-now.js')).openSky();
  setTimeout(() => { const ev = eventsBetween(t, new Date(+t + 40 * 864e5)).filter(e => e.type !== 'phase' || e.quarter % 2 === 0).slice(0, 4); $('hm-dates').innerHTML = ev.map(e => `<li><i>${dayOf(e.date)}</i><span>${e.type === 'phase' || e.type === 'eclipse' ? esc(e.text) : `${e.body} ${esc(e.text)}`}</span></li>`).join(''); }, 60);
}
// ---- your chart: the form, or the three things people ask about first
function you() {
  const box = $('hm-you'), me = getMe(), a = artById('lilly-nativity');
  const art = `<div class="hy-a"><img src="${R(`assets/img/ink/${a.id}.webp`)}" alt="${esc(a.alt)}" loading="lazy" width="${a.w}" height="${a.h}"></div>`;
  $('hm-mine').textContent = me ? 'My chart' : 'See my chart';
  if (!me) { box.innerHTML = `${art}<div class="hy-t"><h2>When were you born?</h2><p>Type it once. You’ll get your chart in plain words, and every tool here fills itself in. It never leaves this device.</p><div id="hy-f"></div></div>`; birthForm(box.querySelector('#hy-f'), { onDone: () => { location.href = R('pages/my-chart.html'); } }); return; }
  const c = castChart(birthInstant(me), me.lat, me.lon), three = [['Sun', 'Sun', c.planets.Sun.lon], ['Moon', 'Moon', c.planets.Moon.lon], ...(me.timeKnown === false ? [] : [['', 'Rising', c.asc]])];
  box.innerHTML = `${art}<div class="hy-t"><h2>${me.name && me.name !== 'Me' ? `${esc(me.name)}’s chart` : 'Your chart'}</h2><ul class="hy-3">${three.map(([g, n, l]) => `<li><i style="background:${lonColor(l)}8c;">${g ? PLANET_GLYPHS[g] : '↑'}</i><span>${n}<b>${signOf(l).name}</b></span></li>`).join('')}</ul><p class="hm-go"><a class="btn" href="${R('pages/my-chart.html')}">Read my chart</a><a class="btn ghost" href="${R('pages/transits.html')}">What’s crossing it now</a></p></div>`;
}
const COVER = { today: 'zodiac-man', you: 'lilly-chart', ask: 'tarot-star', choose: 'planet-moon', calendars: 'apian-volvelle', symbols: 'sign-leo', library: 'lilly-portrait', learn: 'armillary-sphere' }, PL = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const DO = { today: 'See what today is like', you: 'Read my chart', ask: 'Ask a question', choose: 'Pick a good day', calendars: 'Look up a date', symbols: 'Learn a symbol', library: 'Read an old book', learn: 'Start from zero' };
const DOOR = { today: 'pages/today.html', you: 'pages/my-chart.html', ask: 'pages/tarot.html', choose: 'pages/moments.html', calendars: 'pages/calendar-wheel.html', symbols: 'pages/planets.html', library: 'pages/gallery.html', learn: 'pages/basics.html' };
function rooms() {
  $('hm-rooms').innerHTML = GROUPS.map((g, k) => { const a = artById(COVER[g.id]); return `<section data-hue="${g.hue}"><a class="hr-c" href="${R(DOOR[g.id])}"><span class="hr-w"><img src="${R(`assets/img/ink/${a.id}.webp`)}" alt="" loading="lazy" width="${a.w}" height="${a.h}"></span><i>Plate ${PL[k]}</i><b>${DO[g.id]}</b></a><p>${g.items.filter(i => i[0] !== 'home').slice(0, 4).map(i => `<a href="${R(i[1])}">${esc(i[2])}</a>`).join(', ')} ${(n => n > 0 ? `<button type="button" class="hr-m" data-g="${g.id}">and ${n} more</button>` : '')(g.items.length - 4 - (g.id === 'today' ? 1 : 0))}</p></section>`; }).join('');
  $('hm-rooms').onclick = e => { const b = e.target.closest('.hr-m'); if (!b) return; const g = GROUPS.find(x => x.id === b.dataset.g), rest = g.items.filter(i => i[0] !== 'home').slice(4); b.insertAdjacentHTML('beforebegin', ', ' + rest.map(i => `<a href="${R(i[1])}">${esc(i[2])}</a>`).join(', ')); b.remove(); };
}
function planets() {
  const now = cast(new Date());
  $('hm-seven').innerHTML = SEVEN.map(n => { const p = now.planets[n]; return `<li><button type="button" data-p="${n}">${planetDisc(n, p.lon, 92)}<b>${n}</b><span>in ${signOf(p.lon).name}${p.retrograde ? ', moving backward' : ''}</span></button></li>`; }).join('');
  $('hm-seven').onclick = e => { const b = e.target.closest('[data-p]'); if (b) card(b.dataset.p, now); };
}
chart = cast(at()); words(); facts(); you(); rooms(); planets();
if (store.get('wb:home') === '3d') sky3d(); else flat();
const redo = () => { off = 0; $('hm-time').value = 0; chart = cast(at()); words(); facts(); planets(); if (api) { api.destroy(); sky3d(); } else flat(); };
document.addEventListener('wb:place', redo); document.addEventListener('wb:me', you);
new MutationObserver(() => { if (api) { api.destroy(); sky3d(); } }).observe(document.documentElement, { attributeFilter: ['data-ui-theme'] });
setInterval(() => { if (!off && !playing && !document.hidden) { base = new Date(); step(); } }, 60000);
$('hm-place').onclick = async () => (await import('./sky-now.js')).openSky();

// the two stages in relief, fetched only when they come near the screen
{ const made = [], box = $('hm-two'), io = new IntersectionObserver(async e => { if (!e.some(x => x.isIntersecting)) return; io.disconnect(); const go = n => { location.href = R(`pages/planets.html#${n.toLowerCase()}`); };
  try { const [{ solarScene }, { hillScene }, { yearModel, dayIndex }] = await Promise.all([import('./relief/solar.js'), import('./relief/hills.js'), import('../core/year-model.js')]); const s = solarScene($('hm-solar'), { stance: 'deep', onPick: n => { location.href = R('pages/solar-system.html'); void n; } }); made.push(s); const now = new Date(), m = await yearModel(now.getFullYear(), now.getMonth() - 1, 6); made.push(hillScene($('hm-hills'), m, { stance: 'half', day: dayIndex(m, now), onPick: go })); } catch { box.hidden = true; } }, { rootMargin: '300px' }); io.observe(box);
  new MutationObserver(() => made.forEach(x => x.theme())).observe(document.documentElement, { attributeFilter: ['data-ui-theme'] }); }
