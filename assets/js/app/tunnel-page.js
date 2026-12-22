// tunnel-page.js — the year tunnel, its flat twin, and the card for one day.
import { mountChrome } from './shared.js';
import { yearModel, OLD, NEW, signAt, dayIndex } from '../core/year-model.js';
import { PLANET_GLYPHS, MODERN_GLYPHS, SIGN_GLYPHS, skyPosition, signOf } from '../core/astro.js';
import { moonPhase, fmtTime } from '../core/sky-facts.js';
import { esc, R, store, moonSVG, phaseName } from './chrome.js';
import { openPlanet, strengthWord } from './planet-card.js';
import { signColor, inkOn } from '../core/hue.js';
import { planetDisc } from '../core/disc.js';
mountChrome('yeartunnel');
const $ = id => document.getElementById(id), GL = { ...PLANET_GLYPHS, ...MODERN_GLYPHS }, ALL = [...OLD, ...NEW], NUM = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
let m, api, day = 0, flat = store.get('wb:dim') === 'flat', busy = 0; const off = new Set(['Moon', ...NEW]);
{ const want = ALL.find(b => b.toLowerCase() === location.hash.slice(1)); if (want) { off.clear(); ALL.forEach(b => b !== want && b !== 'Sun' && off.add(b)); } }
const long = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const NOW = new Date(); let rolling = true;

async function load(year = null) {
  const my = ++busy; rolling = year === null; $('yt-roll').setAttribute('aria-pressed', String(rolling)); $('yt-say').textContent = `Working out ${rolling ? 'the months ahead' : year}, day by day…`; m = null;
  const got = rolling ? await yearModel(NOW.getFullYear(), NOW.getMonth(), 13) : await yearModel(year); if (my !== busy) return; m = got; $('yt-scrub').max = m.n - 1; $('yt-say').textContent = '';
  day = +NOW >= m.t0 && +NOW < m.t0 + m.n * 864e5 ? dayIndex(m, NOW) : 0; legend(); strip(); show();
}
async function show() {
  $('yt-3d').setAttribute('aria-pressed', String(!flat)); $('yt-2d').setAttribute('aria-pressed', String(flat)); $('yt-stage').hidden = flat; $('yt-tools').hidden = flat; $('yt-strip-wrap').classList.toggle('is-main', flat);
  if (flat) { api?.destroy(); api = null; setDay(day); return; }
  try {
    const [{ buildTunnel }, s] = await Promise.all([import('./three/tunnel.js'), import('./three/stage.js')]); if (!s.hasWebGL()) throw 0; api?.destroy();
    api = buildTunnel($('yt-stage'), m, { onDay: d => { day = d; card(); }, onPick: b => pick(b) }); for (const b of off) api.show(b, false); api.onStop = api.onEnd = () => playing(false); api.go(day, true); rails(); api.stand(true); $('yt-out').setAttribute('aria-pressed', 'true'); $('yt-out').textContent = 'Go inside';
  } catch { flat = true; $('yt-say').textContent = 'This browser can’t draw in 3D, so here is the flat year.'; show(); }
}
const pick = b => openPlanet(b, { date: m.dates[day], isDay: true, planets: { [b]: skyPosition(b, m.dates[day]) } });
function setDay(d) { day = Math.max(0, Math.min(m.n - 1, Math.round(d))); if (api) api.go(day); card(); }
function near(dir) { const t = +m.dates[day], ev = m.events.filter(e => e.type !== 'phase' && !off.has(e.body) || e.type === 'eclipse'); const e = dir > 0 ? ev.find(e => dayIndex(m, e.date) > day) : ev.filter(e => dayIndex(m, e.date) < day).pop(); if (e) setDay(dayIndex(m, e.date)); }
let lastCard = 0, cardT = 0;
function card() { const now = performance.now(); clearTimeout(cardT); if (now - lastCard < 90) { cardT = setTimeout(card, 100); return; } lastCard = now;
  if (!m) return; const d = m.dates[day], a = moonPhase(d); $('yt-scrub').value = day; $('yt-date').textContent = long(d); $('yt-moon').innerHTML = `${moonSVG(a, 40)}<span>${phaseName(a)}<br>in ${signAt(m, 'Moon', day)}</span>`;
  const ev = m.events.filter(e => Math.abs(dayIndex(m, e.date) - day) <= 1); $('yt-ev').innerHTML = ev.map(e => `<li><b>${dayIndex(m, e.date) === day ? 'Today' : dayIndex(m, e.date) < day ? 'Yesterday' : 'Tomorrow'}</b> ${e.type === 'phase' || e.type === 'eclipse' ? esc(e.text) : `${e.body} ${esc(e.text)}`}, ${fmtTime(e.date)}</li>`).join('') || '<li class="muted">Nothing changes sign or turns within a day of this.</li>';
  $('yt-list').innerHTML = OLD.map(b => { const s = m.bodies[b].score[day]; return `<li><button type="button" class="lk" data-b="${b}" ><span class="yt-pd">${planetDisc(b, m.bodies[b].lon[day], 30)}</span>${b}</button><span>${signAt(m, b, day)}${m.bodies[b].speed[day] < 0 ? ', backward' : ''}</span><em data-s="${Math.sign(s)}" title="${strengthWord(s)}">${NUM(s)}</em></li>`; }).join('');
  const t = $('yt-strip').querySelector('.yt-cur'); if (t) t.setAttribute('transform', `translate(${x(day)} 0)`);
  $('yt-links').innerHTML = `<a class="chiplink" href="${R(`pages/calendar-compare.html?at=${d.toISOString()}&lat=51.48&lon=0&zone=UTC&system=regiomontanus`)}">This day in every calendar</a>`;
}
function legend() { $('yt-leg').innerHTML = ALL.map(b => `<button type="button" data-b="${b}" aria-pressed="${!off.has(b)}"><i>${GL[b]}</i> ${b}</button>`).join(''); }
$('yt-leg').onclick = e => { const b = e.target.closest('button')?.dataset.b; if (!b) return; off.has(b) ? off.delete(b) : off.add(b); api?.show(b, !off.has(b)); legend(); strip(); $('yt-leg').querySelector(`[data-b="${b}"]`).focus(); };
$('yt-list').onclick = e => { const b = e.target.closest('[data-b]')?.dataset.b; if (b) pick(b); };

// ---- the flat year: one river per planet, as wide as it is strong
const PX = 3, L = 92, RH = 54, x = i => L + i * PX;
function strip() {
  const rows = ALL.filter(b => !off.has(b) && b !== 'Moon'), H = 34 + rows.length * RH + 26, W = L + m.n * PX + 10; let o = '';
  for (const { i, mid } of m.months) { o += `<path d="M${x(i)} 24V${H - 18}" stroke="var(--ui-border)"/><text x="${x(i) + 6}" y="17" class="yt-mo">${mid.toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' })}</text>`; }
  rows.forEach((b, r) => { const y = 34 + r * RH + RH / 2, q = m.bodies[b], h = i => 2 + (Math.max(-5, Math.min(9, q.smooth[i])) + 5) * 1.35; const band = (a, z, c) => { let up = '', dn = ''; for (let i = a; i <= z; i += Math.max(1, Math.min(2, z - i))) { up += `${i === a ? 'M' : 'L'}${x(i)} ${(y - h(Math.min(m.n - 1, i))).toFixed(1)}`; dn = `L${x(i)} ${(y + h(Math.min(m.n - 1, i))).toFixed(1)}` + dn; if (i === z) break; } return `<path d="${up}${dn}Z" fill="${c}"/>`; };
    const c = 'var(--ui-ink)'; let gl = ''; o += `<text x="8" y="${y + 6}" class="yt-nm">${GL[b]} ${b}</text>`;
    let i0 = 0; for (let i = 1; i <= m.n; i++) if (i === m.n || Math.floor(q.lon[i] / 30) !== Math.floor(q.lon[i - 1] / 30)) { const sg = Math.floor(q.lon[i0] / 30); o += band(i0, i, signColor(sg)); if ((i - i0) * PX > 22) gl += `<text x="${x((i0 + i) / 2)}" y="${y + 6}" class="yt-sg" fill="${inkOn(signColor(sg))}">${SIGN_GLYPHS[sg]}</text>`; if (i < m.n) gl += `<path d="M${x(i)} ${y - 22}v44" stroke="var(--ui-canvas)" stroke-width="2"/>`; i0 = i; } o += gl;
    for (let i = 1; i < m.n; i++) if (q.speed[i] < 0) { const s = i; while (i < m.n && q.speed[i] < 0) i++; o += `<path d="M${x(s)} ${y + 23}H${x(i)}" stroke="${c}" stroke-width="3" stroke-dasharray="3 4"/>`; } });
  for (const e of m.events) { const i = (e.date - m.t0 - 432e5) / 864e5; if (e.type === 'phase' && e.quarter % 2 === 0) o += `<circle cx="${x(i)}" cy="${H - 10}" r="4.500" fill="${e.quarter ? 'var(--moon-lit)' : 'none'}" stroke="var(--ui-muted)"/>`; if (e.type === 'eclipse') o += `<path d="M${x(i)} 26V${H - 18}" stroke="var(--ui-accent)" stroke-width="1.500" stroke-dasharray="2 3"/>`; }
  $('yt-strip').innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="The year as a strip. Each planet is a band, wider when Lilly’s table calls it stronger.">${o}<g class="yt-cur" transform="translate(${x(day)} 0)"><path d="M0 22V${H - 18}" stroke="var(--ui-ink)" stroke-width="2"/><circle cy="22" r="5" fill="var(--ui-ink)"/></g></svg>`;
  const sc = $('yt-strip'); sc.scrollLeft = x(day) - sc.clientWidth / 2;
  $('yt-dates').innerHTML = m.months.map(({ mid }) => { const ev = m.events.filter(e => e.date.getUTCMonth() === mid.getUTCMonth() && e.date.getUTCFullYear() === mid.getUTCFullYear() && (e.type === 'phase' ? e.quarter % 2 === 0 : !off.has(e.body) || e.type === 'eclipse')); return `<section><h3>${mid.toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h3><ul>${ev.map(e => `<li><button type="button" class="lk" data-d="${dayIndex(m, e.date)}"><time>${e.date.toLocaleDateString(undefined, { day: 'numeric', timeZone: 'UTC' })}</time> ${e.type === 'phase' || e.type === 'eclipse' ? esc(e.text) : `${GL[e.body]} ${e.body} ${esc(e.text)}`}</button></li>`).join('')}</ul></section>`; }).join('');
}
$('yt-strip').onclick = e => { const r = $('yt-strip').querySelector('svg').getBoundingClientRect(); setDay((e.clientX - r.left - L) / PX); };
$('yt-dates').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; setDay(+b.dataset.d); (flat ? $('yt-strip') : $('yt-stage')).scrollIntoView({ block: 'center', behavior: 'smooth' }); };
const playing = on => { $('yt-play').setAttribute('aria-pressed', String(on)); $('yt-play').textContent = on ? 'Pause' : 'Fly'; };
$('yt-play').onclick = () => { const on = $('yt-play').getAttribute('aria-pressed') !== 'true'; if (on && api?.outside) { api.stand(false); $('yt-out').setAttribute('aria-pressed', 'false'); $('yt-out').textContent = 'See it from outside'; } if (on && day >= m.n - 2) api.go(0, true); api?.play(on ? 11 : 0); playing(on); };
$('yt-out').onclick = e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', String(on)); e.target.textContent = on ? 'Go inside' : 'See it from outside'; api?.play(0); playing(false); api?.stand(on); };
$('yt-prev').onclick = () => near(-1); $('yt-next').onclick = () => near(1); $('yt-scrub').oninput = e => { api?.play(0); playing(false); setDay(+e.target.value); };
$('yt-today').onclick = () => { if (+NOW < m.t0 || +NOW > m.t0 + m.n * 864e5) { $('yt-year').value = ''; load(); } else setDay(dayIndex(m, NOW)); };
$('yt-roll').onclick = () => { $('yt-year').value = ''; load(); };
$('yt-year').onchange = e => { const y = Math.round(+e.target.value); if (y >= 1600 && y <= 2199) load(y); else $('yt-say').textContent = 'Pick a year from 1600 to 2199.'; };
$('yt-3d').onclick = () => { flat = false; store.set('wb:dim', '3d'); m && show(); }; $('yt-2d').onclick = () => { flat = true; store.set('wb:dim', 'flat'); m && show(); };
function rails() { const v = $('yt-birth').value; $('yt-birth-say').textContent = ''; if (!v) { api?.setRails([]); return; } const d = new Date(v + 'T12:00:00Z'); if (isNaN(d)) return; const l = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(b => [b, skyPosition(b, d).lon]); api?.setRails(l);
  const hits = []; for (const [nb, lon] of l) for (const b of ['Jupiter', 'Saturn', 'Mars']) { const q = m.bodies[b].lon; for (let i = 1; i < m.n; i++) { const a = ((q[i - 1] - lon + 540) % 360) - 180, c = ((q[i] - lon + 540) % 360) - 180; if (a * c <= 0 && Math.abs(a - c) < 10) hits.push([i, b, nb]); } } hits.sort((a, b) => a[0] - b[0]);
  $('yt-birth-say').innerHTML = hits.length ? 'In this stretch ' + hits.slice(0, 6).map(([i, b, nb]) => `${b} crosses your ${nb} on ${m.dates[i].toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`).join('; ') + '.' : 'Mars, Jupiter and Saturn cross none of these places this year.'; }
$('yt-birth').onchange = () => m && rails();
load();
new MutationObserver(() => { if (m && api) show(); }).observe(document.documentElement, { attributeFilter: ['data-ui-theme'] });
