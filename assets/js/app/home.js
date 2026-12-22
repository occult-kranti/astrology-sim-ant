// home.js — the front page: the sky over your place, now, as a globe.
import { mountChrome } from './shared.js';
import { castChart, skyPosition, PLANET_GLYPHS, signOf } from '../core/astro.js';
import { allAspects } from '../core/aspects.js';
import { essentialDignity } from '../core/dignities.js';
import { nextPhases, eventsBetween, fmtDay, fmtTime, moonPhase } from '../core/sky-facts.js';
import { figure } from '../core/planet-figures.js';
import { artById } from '../core/data/art-credits.js';
import { GROUPS } from '../core/data/atlas-map.js';
import { R, esc, icon, store, phaseName } from './chrome.js';
import { getPlace } from './sky-now.js';
import { strengthWord } from './planet-card.js';

mountChrome('home');
const $ = id => document.getElementById(id), SEVEN = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const place = () => getPlace() || { name: 'Greenwich', lat: 51.48, lon: 0, guess: true };
const card = async (n, c) => (await import('./planet-card.js')).openPlanet(n, c);
let api = null, off = 0, playing = 0, base = new Date(), chart = null;
const at = () => new Date(+base + off * 60000);
const cast = d => { const p = place(); return castChart(d, p.lat, p.lon); };

function words() {
  const d = at(), p = place(), c = chart, a = moonPhase(d), up = SEVEN.filter(n => above(c, n));
  $('hm-when').textContent = `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, ${fmtTime(d)}`;
  $('hm-title').textContent = p.guess ? 'The sky now' : `The sky over ${p.name.replace(/^near /, '').replace(/,.*$/, '')}`;
  const ph = nextPhases(d, 1)[0], days = Math.round((ph.date - d) / 864e5);
  $('hm-say').textContent = `${signOf(c.asc).name} is rising. The Moon is in ${signOf(c.planets.Moon.lon).name}, ${phaseName(a).toLowerCase()}${days > 0 ? `, ${days === 1 ? 'a day' : `${days} days`} from ${ph.name.replace('First', 'first').replace('Last', 'last')}` : ''}. ${up.length ? `Above the horizon: ${list(up)}.` : 'None of the seven planets is up.'}`;
}
const list = a => a.map(n => n === 'Sun' || n === 'Moon' ? 'the ' + n : n).join(', ').replace(/, ([^,]*)$/, ' and $1');
const above = (c, n) => c.planets[n].house >= 7; // houses 7 to 12 are the half of the sky above the ground
async function sky3d() {
  const host = $('hm-stage');
  try {
    const [{ buildSphere }, s] = await Promise.all([import('./three/sphere.js'), import('./three/stage.js')]); if (!s.hasWebGL()) throw 0;
    const narrow = innerWidth < 760; host.classList.add('is-live');
    api = buildSphere(host, chart, allAspects(chart.planets), { onPick: n => card(n, chart), onSign: async i => (await import('./sign-card.js')).openSign(i), dist: narrow ? 4.5 : 4.15 });
    host.querySelector('.stage-bar').hidden = false;
  } catch { flat(); }
}
async function flat() { const { renderChart } = await import('../core/chart.js'); api?.destroy(); api = null; const h = $('hm-stage'); h.classList.remove('stage', 'is-live'); h.querySelector('.stage-bar').hidden = true; $('hm-flat').hidden = false; const s = renderChart($('hm-flat'), chart, allAspects(chart.planets), { size: 560 }); s.dataset.dim = '1'; }
const step = () => { chart = cast(at()); api?.setTime(at(), chart.planets, allAspects(chart.planets), { withHouses: off === 0 }); words(); };
$('hm-time').oninput = e => { off = +e.target.value; step(); };
$('hm-play').onclick = e => { playing = !playing; e.target.textContent = playing ? 'Stop' : 'Run the day'; e.target.setAttribute('aria-pressed', String(!!playing)); let last = 0; const go = t => { if (!playing) return; requestAnimationFrame(go); if (t - last < 66) return; last = t; off = off >= 720 ? -720 : off + 6; $('hm-time').value = off; step(); }; if (playing) go(0); };
$('hm-in').onclick = e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', String(on)); e.target.textContent = on ? 'Step back out' : 'Stand under it'; api?.inside(on); };

function planets() {
  const now = cast(new Date());
  $('hm-seven').innerHTML = SEVEN.map(n => { const p = now.planets[n], d = essentialDignity(n, p.lon, now.isDay); return `<li><button type="button" data-p="${n}">${figure(n, 104)}<b>${n}</b><span>${signOf(p.lon).name}${p.retrograde ? ', backward' : ''}</span><small data-s="${Math.sign(d.total)}">${strengthWord(d.total)}</small></button></li>`; }).join('');
  $('hm-seven').onclick = e => { const b = e.target.closest('[data-p]'); if (b) card(b.dataset.p, now); };
}
function dates() {
  const from = new Date(), to = new Date(+from + 32 * 864e5); const ev = eventsBetween(from, to).filter(e => (e.type !== 'phase' || e.quarter % 2 === 0));
  $('hm-dates').innerHTML = ev.slice(0, 9).map(e => `<li style="--c:var(--chart-body-${e.body.toLowerCase()})"><time datetime="${e.date.toISOString()}">${fmtDay(e.date)}</time><i>${PLANET_GLYPHS[e.body] || { Uranus: '♅', Neptune: '♆', Pluto: '♇' }[e.body]}</i><span>${e.type === 'phase' || e.type === 'eclipse' ? esc(e.text) : `${e.body} ${esc(e.text)}`}</span></li>`).join('');
}
const COVER = { today: 'zodiac-man', charts: 'lilly-chart', calendars: 'apian-volvelle', moments: 'tarot-moon', lilly: 'lilly-portrait', magic: 'picatrix', india: 'four-planets', oracles: 'tarot-star', library: 'john-dee', learn: 'armillary-sphere' };
function rooms() {
  $('hm-rooms').innerHTML = GROUPS.filter(g => g.id !== 'today').map(g => { const a = artById(COVER[g.id]); return `<section data-hue="${g.hue}"><a class="hm-cover" href="${R(g.items[0][1])}" tabindex="-1" aria-hidden="true"><img src="${R('assets/img/art/' + a.file)}" alt="" loading="lazy" width="${a.w}" height="${a.h}"></a><div><h3>${icon(g.icon, 24)} ${esc(g.label)}</h3><p>${esc(g.line)}.</p><ul>${g.items.slice(0, 5).map(i => `<li><a href="${R(i[1])}">${esc(i[2])}</a></li>`).join('')}</ul>${g.items.length > 5 ? `<button type="button" class="hm-more" data-g="${g.id}">${g.items.length - 5} more</button>` : ''}</div></section>`; }).join('');
  $('hm-rooms').onclick = e => { const b = e.target.closest('.hm-more'); if (!b) return; const g = GROUPS.find(x => x.id === b.dataset.g), ul = b.previousElementSibling, n = ul.children.length; ul.insertAdjacentHTML('beforeend', g.items.slice(5).map(i => `<li><a href="${R(i[1])}">${esc(i[2])}</a></li>`).join('')); b.remove(); ul.children[n].querySelector('a').focus({ preventScroll: true }); };
}
chart = cast(at()); words(); planets(); rooms(); setTimeout(dates, 60);
if (store.get('wb:dim') === 'flat') flat(); else sky3d();
document.addEventListener('wb:place', () => { off = 0; $('hm-time').value = 0; chart = cast(at()); words(); planets(); if (api) { api.destroy(); sky3d(); } });
setInterval(() => { if (!off && !playing && !document.hidden) { base = new Date(); step(); } }, 60000);
$('hm-place').onclick = async () => (await import('./sky-now.js')).openSky();
