// houses-page.js — the old square chart as a map of the twelve houses.
import { mountChrome } from './shared.js';
import { HOUSES } from '../core/data/houses.js';
import { castChart, PLANET_GLYPHS, SIGN_GLYPHS, signOf } from '../core/astro.js';
import { getPlace } from './sky-now.js';
import { openPlanet } from './planet-card.js';
import { esc, R } from './chrome.js';
mountChrome('houses');
const $ = id => document.getElementById(id), pl = getPlace() || { lat: 51.48, lon: 0, name: 'Greenwich' }, c = castChart(new Date(), pl.lat, pl.lon);
let on = +(location.hash.match(/^#h(\d+)$/) || [])[1] || 1;
// the square figure: outer square, a diamond through its midpoints, an inner square
const S = 600, A = 0, M = S / 2, Q = S / 4, T = S * 3 / 4, Z = S;
const SHAPE = { 1: [[A, M], [Q, Q], [M, M], [Q, T]], 10: [[M, A], [T, Q], [M, M], [Q, Q]], 7: [[Z, M], [T, T], [M, M], [T, Q]], 4: [[M, Z], [Q, T], [M, M], [T, T]], 12: [[A, A], [Q, Q], [A, M]], 11: [[A, A], [M, A], [Q, Q]], 9: [[M, A], [Z, A], [T, Q]], 8: [[Z, A], [Z, M], [T, Q]], 6: [[Z, M], [Z, Z], [T, T]], 5: [[Z, Z], [M, Z], [T, T]], 3: [[M, Z], [A, Z], [Q, T]], 2: [[A, Z], [A, M], [Q, T]] };
const WORD = ['', 'Life', 'Money', 'Siblings', 'Home', 'Children', 'Illness', 'Marriage', 'Death', 'Journeys', 'Office', 'Friends', 'Prison'];
function draw() {
  $('hs-map').innerHTML = `<svg viewBox="-6 -6 612 612" role="group" aria-label="The square chart with twelve houses">${HOUSES.map(h => { const p = SHAPE[h.n], cx = p.reduce((a, b) => a + b[0], 0) / p.length, cy = p.reduce((a, b) => a + b[1], 0) / p.length, inn = Object.keys(PLANET_GLYPHS).filter(b => c.planets[b]?.house === h.n), s = signOf(c.cusps[h.n]).index; return `<g data-h="${h.n}" tabindex="0" role="button" aria-label="House ${h.n}, ${WORD[h.n]}" class="${h.n === on ? 'is-on' : ''} is-${h.type}"><polygon points="${p.map(q => q.join(',')).join(' ')}"/><text x="${cx}" y="${cy - 14}" class="n">${h.n} <tspan class="s">${SIGN_GLYPHS[s]}</tspan></text><text x="${cx}" y="${cy + 10}" class="w">${WORD[h.n]}</text><text x="${cx}" y="${cy + 34}" class="p">${inn.map(b => PLANET_GLYPHS[b]).join(' ')}</text></g>`; }).join('')}</svg>`;
}
function say() {
  const h = HOUSES[on - 1], inn = Object.keys(PLANET_GLYPHS).filter(b => c.planets[b]?.house === on);
  $('hs-say').innerHTML = `<p class="pl-t">${esc(h.latin)}, ${h.type.toLowerCase()}${h.angle ? `, the ${esc(h.angle)}` : ''}</p><h2>House ${on}: ${WORD[on]}</h2><p>${esc(h.signifies)}</p><dl class="pl-dl"><dt>Body</dt><dd>${esc(h.bodyPart)}</dd><dt>Goes with</dt><dd>${esc(h.cosig)}</dd>${h.joy ? `<dt>Joy of</dt><dd>${esc(h.joy)}</dd>` : ''}<dt>In it now</dt><dd>${inn.map(b => `<button type="button" class="lk" data-p="${b}">${PLANET_GLYPHS[b]} ${b.replace(/([a-z])Node/, '$1 Node')}</button>`).join(' ') || 'nothing'}</dd></dl><h3>What people asked Lilly under it</h3><ul>${h.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul><div class="sheet-links"><a href="${R('pages/book2/houses.html')}">How each is judged</a><a href="${R('pages/book2/horary.html')}">Ask one yourself</a><a href="${R('pages/connections.html#house-' + on)}">All its connections</a></div>`;
}
const pick = n => { on = n; draw(); say(); try { history.replaceState(null, '', '#h' + n); } catch { /* fine */ } };
$('hs-map').onclick = e => { const g = e.target.closest('[data-h]'); if (g) { pick(+g.dataset.h); if (innerWidth < 900) $('hs-say').scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
$('hs-map').onkeydown = e => { const g = e.target.closest('[data-h]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(+g.dataset.h); $('hs-map').querySelector(`[data-h="${on}"]`).focus(); } };
$('hs-say').onclick = e => { const b = e.target.closest('[data-p]'); if (b) openPlanet(b.dataset.p, c); };
$('hs-where').textContent = `Signs and planets as they stand now over ${pl.name.replace(/^near /, '')}.`;
draw(); say();
