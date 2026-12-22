// calendar-wheel.js — the wheel page: turn, read, compare.
import { mountChrome } from './shared.js';
import { RINGS, ringSpans, ringDate, ringSupported, noon } from '../core/calendar-rings.js';
import { eraLegis } from '../core/thelemic.js';
import { signOf, skyPosition } from '../core/astro.js';
import { moonPhase, nextPhases, fmtDay } from '../core/sky-facts.js';
import { esc, R, store, moonSVG, phaseName } from './chrome.js';
import { paint, TURN } from './three/calendar-disc.js';
mountChrome('calendarwheel');
const $ = id => document.getElementById(id), DAY = 864e5; let day, m, api, flat = store.get('wb:dim') === 'flat', dragged = 0;
{ const n = new Date(); day = new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), 12)); }
const LO = Date.UTC(1900, 6, 2), HI = Date.UTC(2100, 5, 30), clamp = d => new Date(Math.max(LO, Math.min(HI, +d)));
const text = (id, d) => { const q = ringDate(id, d); return `${q.day} ${q.month}${q.year ? ' ' + q.year : ''}`; };
function read() {
  $('cw-date').value = day.toISOString().slice(0, 10); $('cw-day').textContent = day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const a = moonPhase(day), sun = signOf(skyPosition('Sun', day).lon), moon = signOf(skyPosition('Moon', day).lon), ph = nextPhases(day, 1)[0];
  $('cw-sky').innerHTML = `${moonSVG(a, 44)}<span>${phaseName(a)}, in ${moon.name}. The Sun is ${Math.floor(sun.degInSign)}° into ${sun.name}. ${ph.name} ${fmtDay(ph.date)}.</span>`;
  $('cw-list').innerHTML = RINGS.map(r => `<li style="--c:${r.hue}"><b>${r.name}</b><span class="cw-v">${ringSupported(r.id) ? esc(text(r.id, day)) : 'not in this browser'}</span><span class="cw-n">${esc(r.line)}${r.starts === 'sunset' ? ' The day itself starts at the sunset before.' : ''} <a href="${R(r.page)}">More</a></span></li>`).join('') + `<li style="--c:#7f4a9f"><b>Thelemic</b><span class="cw-v">Anno ${esc(eraLegis(day).anno)}</span><span class="cw-n">Counted from the spring of 1904, in rounds of twenty-two years. <a href="${R('pages/thelemic-times.html')}">More</a></span></li>`;
  $('cw-links').innerHTML = `<a class="chiplink" href="${R(`pages/calendar-compare.html?at=${day.toISOString()}&lat=51.48&lon=0&zone=UTC&system=regiomontanus`)}">Go deeper on this day</a><a class="chiplink" href="${R('pages/year-tunnel.html')}">See the planets of this year</a><a class="chiplink" href="${R('pages/calendar-search.html')}">Find days like it</a>`;
}
function spin(n) { const was = +day; day = clamp(+day + n * DAY); const real = Math.round((+day - was) / DAY); read(); return real; }
function rebase() { m = ringSpans(day); if (api) { api.skin(m); } if (flat) drawFlat(); }
let t = 0; const settle = () => { clearTimeout(t); t = setTimeout(() => { if (Math.abs(+day - +m.centre) > 45 * DAY) rebase(); }, 260); };
function set(d) { const old = +day; day = clamp(noon(d)); read(); const n = Math.round((+day - old) / DAY); if (Math.abs(+day - +m.centre) > 150 * DAY) rebase(); else { api?.to(api.off + n); turnFlat(); settle(); } }
let cv = null; function drawFlat() { const h = $('cw-flat'); cv = paint(1600, m); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Eight calendars as rings round the same year. The chosen day is at the top.'); h.querySelector('canvas')?.remove(); h.prepend(cv); turnFlat(); }
const turnFlat = () => { if (cv && flat) cv.style.rotate = `${-(+day - +m.centre) / DAY * TURN}rad`; };
async function show() {
  $('cw-3d').setAttribute('aria-pressed', String(!flat)); $('cw-2d').setAttribute('aria-pressed', String(flat)); $('cw-stage').hidden = flat; $('cw-flat').hidden = !flat;
  if (flat) { api?.destroy(); api = null; m = ringSpans(day); return drawFlat(); }
  try { const s = await import('./three/stage.js'); if (!s.hasWebGL()) throw 0; const { buildDisc } = await import('./three/calendar-disc.js'); m = ringSpans(day); api = await buildDisc($('cw-stage'), m, { onDay: n => { const r = spin(n); if (r !== n) api.to(api.off - n + r); settle(); } }); } catch (e) { console.warn(e); flat = true; show(); }
}
$('cw-3d').onclick = () => { flat = false; store.set('wb:dim', '3d'); show(); }; $('cw-2d').onclick = () => { flat = true; store.set('wb:dim', 'flat'); show(); };
$('cw-date').onchange = e => { const d = new Date(e.target.value + 'T12:00:00Z'); if (!isNaN(d)) set(d); };
document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => set(new Date(+day + +b.dataset.n * DAY)));
$('cw-today').onclick = () => { const n = new Date(); set(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), 12))); };
{ let x = null, acc = 0; const h = $('cw-flat'); h.onpointerdown = e => { x = e.clientX; acc = 0; h.setPointerCapture(e.pointerId); }; h.onpointermove = e => { if (x === null) return; acc += (e.clientX - x) * -.3; x = e.clientX; const n = Math.trunc(acc); acc -= n; if (n) { spin(n); turnFlat(); } }; h.onpointerup = h.onpointercancel = () => { x = null; settle(); }; }
$('cw-new').innerHTML = (() => { const from = +day, out = []; for (const r of RINGS) { if (!ringSupported(r.id)) continue; let y = ringDate(r.id, day).year; for (let i = 1; i < 400; i++) { const d = new Date(from + i * DAY), q = ringDate(r.id, d); if (q.year !== y) { out.push([d, r, q.year]); break; } } } return out.sort((a, b) => a[0] - b[0]).map(([d, r, y]) => `<li><button type="button" class="lk" data-d="${+d}"><time>${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}</time> ${r.name} ${esc(y)}</button></li>`).join(''); })();
$('cw-new').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { set(new Date(+b.dataset.d)); $('cw-day').scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
document.fonts?.load('400 20px Title Page').then(() => document.fonts.load('20px Astro', '♈')).finally(() => { read(); show(); });
new MutationObserver(() => { api?.destroy(); api = null; m = ringSpans(day); show(); }).observe(document.documentElement, { attributeFilter: ['data-ui-theme'] });
