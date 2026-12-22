// banquet.js — the table: twelve dishes, and the seven planets sitting where
// they really are today.
import { mountChrome } from './shared.js';
import { DISHES, SIDES } from '../core/banquet.js';
import { planetDisc } from '../core/disc.js';
import { castChart, signOf, SIGN_GLYPHS } from '../core/astro.js';
import { openPlanet } from './planet-card.js';
import { esc, R } from './chrome.js';
mountChrome('banquet');
const $ = id => document.getElementById(id), SEVEN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'], c = castChart(new Date(), 51.51, -.13), at = SEVEN.map(n => ({ n, lon: c.planets[n].lon, i: signOf(c.planets[n].lon).index }));
const TALL = innerWidth < 700, [W, H, CX, CY, RX, RY] = TALL ? [700, 940, 350, 470, 262, 345] : [1000, 640, 500, 330, 395, 214], pos = (lon, k = 1) => { const a = (180 + lon) * Math.PI / 180; return [CX + Math.cos(a) * RX * k, CY - Math.sin(a) * RY * k]; };
let pick = signOf(c.planets.Sun.lon).index;
const seats = (() => { const a = at.map(q => ({ ...q, s: q.lon })).sort((x, y) => x.s - y.s); for (let k = 0; k < 60; k++) for (let i = 0; i < a.length; i++) { const b = a[(i + 1) % a.length], gap = ((b.s - a[i].s) % 360 + 360) % 360; if (gap < 19) { a[i].s -= (19 - gap) / 2; b.s += (19 - gap) / 2; } } return a; })();
function table() {
  const figs = seats.map(q => { const [x, y] = pos(q.s, TALL ? 1.1 : 1.12), s = (y < CY ? 104 : 124) * (TALL ? 1.24 : 1); return { y, h: `<g class="bq-g" data-p="${q.n}" tabindex="0" role="button" aria-label="${q.n}, sitting at ${DISHES[q.i].sign}" transform="translate(${(x - s / 2).toFixed(1)} ${(y - s * (y < CY ? .92 : .4)).toFixed(1)})">${planetDisc(q.n, q.lon, s)}</g>` }; });
  $('bq-table').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="A round table with twelve dishes. The seven planets sit at the signs they are in today.">${figs.filter(f => f.y < CY).sort((a, b) => a.y - b.y).map(f => f.h).join('')}
    <ellipse cx="${CX}" cy="${CY + 16}" rx="${RX}" ry="${RY}" fill="var(--ui-ink)"/><ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="#f3e7cd" stroke="#24170e" stroke-width="2"/><ellipse cx="${CX}" cy="${CY}" rx="${RX - 14}" ry="${RY - 10}" fill="none" stroke="#98291b" stroke-width="2.500"/><ellipse cx="${CX}" cy="${CY}" rx="${RX - 22}" ry="${RY - 16}" fill="none" stroke="#98291b" stroke-width="1"/>
    <g class="bq-ink" transform="translate(${CX - 72} ${CY - 74})">${pudding()}</g>
    ${DISHES.map((d, i) => { const [x, y] = pos(i * 30 + 15, TALL ? .76 : .74), s = (TALL ? 1.6 : 1.25) + (y - CY) / 1100; return `<g class="bq-d${i === pick ? ' is-on' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${d.sign}: ${esc(d.name)}" transform="translate(${(x - 32 * s).toFixed(1)} ${(y - 40 * s).toFixed(1)}) scale(${s.toFixed(3)})"><ellipse class="bq-halo" cx="32" cy="43" rx="37" ry="19"/>${d.art}<text x="32" y="66" text-anchor="middle">${SIGN_GLYPHS[i]}</text></g>`; }).join('')}
    ${figs.filter(f => f.y >= CY).sort((a, b) => a.y - b.y).map(f => f.h).join('')}</svg>`;
}
const pudding = () => { const k = '#24170e'; return `<ellipse cx="72" cy="112" rx="70" ry="24" fill="#c8cedb" stroke="${k}" stroke-width="3"/><path d="M14 104C10 54 38 34 72 34C106 34 134 54 130 104Q72 128 14 104Z" fill="#6e3b22" stroke="${k}" stroke-width="3.200"/><path d="M30 60C34 38 54 33 72 33C90 33 110 38 114 60C108 72 101 57 95 68C89 78 83 60 74 72C66 82 60 62 52 69C44 76 38 62 30 60Z" fill="#fff8e6" stroke="${k}" stroke-width="2.600"/><g fill="#3a1c10">${[[40, 86], [60, 95], [82, 88], [104, 94], [112, 78], [30, 74], [72, 106]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.400"/>`).join('')}</g><path d="M72 32C60 28 52 16 60 8C64 12 70 14 72 22C74 14 82 10 88 8C92 18 84 28 72 32Z" fill="#3f8a57" stroke="${k}" stroke-width="2.400"/><circle cx="68" cy="32" r="5" fill="#d9432f" stroke="${k}" stroke-width="2"/><circle cx="78" cy="33" r="5" fill="#d9432f" stroke="${k}" stroke-width="2"/>`; };
function say() {
  const d = DISHES[pick], here = at.filter(q => q.i === pick).map(q => q.n === 'Sun' || q.n === 'Moon' ? 'the ' + q.n : q.n);
  $('bq-say').innerHTML = `<div class="bq-plate"><svg viewBox="0 0 64 60" aria-hidden="true">${d.art}</svg></div><div><h2>${SIGN_GLYPHS[pick]} ${d.sign}: ${esc(d.name)}</h2><blockquote>${esc(d.said)}</blockquote><p>${esc(d.note)}</p><p class="muted">${here.length ? `Eating it today: ${here.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : 'Nobody is sitting here today.'} <a href="${R('pages/signs.html#' + d.sign.toLowerCase())}">More on ${d.sign}</a></p></div>`;
}
const choose = i => { pick = i; table(); say(); };
$('bq-table').onclick = e => { const d = e.target.closest('.bq-d'), g = e.target.closest('.bq-g'); if (g) openPlanet(g.dataset.p); else if (d) { choose(+d.dataset.i); if (innerWidth < 800) $('bq-say').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
$('bq-table').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('[data-i],[data-p]'); if (t) { e.preventDefault(); t.dataset.p ? openPlanet(t.dataset.p) : (choose(+t.dataset.i), $('bq-table').querySelector(`[data-i="${pick}"]`)?.focus()); } } };
$('bq-list').innerHTML = DISHES.map((d, i) => `<li><button type="button" class="lk" data-i="${i}">${SIGN_GLYPHS[i]} ${d.sign}</button> <span>${esc(d.name)}</span></li>`).join(''); $('bq-list').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { choose(+b.dataset.i); $('bq-say').scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
$('bq-sides').innerHTML = SIDES.map(s => `<li>${esc(s)}</li>`).join('');
$('bq-bday').onchange = e => { const d = new Date(e.target.value + 'T12:00:00Z'); if (!isNaN(d)) { choose(signOf(castChart(d, 0, 0).planets.Sun.lon).index); $('bq-yours').textContent = `Yours is ${DISHES[pick].name.toLowerCase()}, for ${DISHES[pick].sign}.`; } };
table(); say();
