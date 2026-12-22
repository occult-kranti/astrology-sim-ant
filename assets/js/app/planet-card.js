// planet-card.js — tap a planet anywhere and this opens: where it is, how
// strong it is and why, its next dates, and every page that is about it.
import { skyPosition as bodyPosition, MODERN_GLYPHS, signOf, PLANET_GLYPHS as OLD_GLYPHS, SIGN_GLYPHS, SIGNS } from '../core/astro.js';
import { essentialDignity } from '../core/dignities.js';
import { PLANETS } from '../core/data/planets.js';
import { nextDates, degText, fmtDay, fmtTime } from '../core/sky-facts.js';
import { figure } from '../core/planet-figures.js';
import { R, esc } from './chrome.js';
import { sheet } from './sky-now.js';

const PLANET_GLYPHS = { ...OLD_GLYPHS, ...MODERN_GLYPHS };
const WHY = { Domicile: 'in its own sign', Exaltation: 'exalted', Triplicity: 'lord of the triplicity', Term: 'in its own term', Face: 'in its own face', Detriment: 'in detriment', Fall: 'in fall', Peregrine: 'without any dignity' };
const NUM = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
export const strengthWord = t => t >= 5 ? 'Strong' : t >= 1 ? 'Has some strength' : t === 0 ? 'Neither strong nor weak' : t > -5 ? 'Weak' : 'Very weak';
const MODERN = { Uranus: 'found in 1781', Neptune: 'found in 1846', Pluto: 'found in 1930' };
export const planetLinks = name => { const l = name.toLowerCase(), seven = !!PLANETS[name];
  return seven ? [[`pages/planets.html#${l}`, 'Rulerships and lesson'], ['pages/year-tunnel.html#' + l, 'Its year'], ['pages/book1/dignities.html', 'Dignity calculator'], ['pages/book1/planetary-hours.html', 'Its hours'], ['pages/astrocartography.html', 'Its lines on Earth'], [`pages/picatrix/kameas.html`, 'Its number square'], ['pages/incense.html', 'Its incense'], ['pages/kabbalah.html', 'On the Tree'], ['pages/connections.html#' + l, 'Everything linked to it']] : [['pages/year-tunnel.html#' + l, 'Its year'], ['pages/astrocartography.html', 'Its lines on Earth'], ['pages/transits.html', 'Transits']]; };

export function openPlanet(name, chart = null) {
  const at = chart?.date || new Date(), p = chart?.planets?.[name] || (PLANET_GLYPHS[name] || MODERN[name] ? bodyPosition(name, at) : null);
  if (!p) return;
  const seven = PLANETS[name], s = signOf(p.lon), isDay = chart ? chart.isDay : true;
  const dig = seven ? essentialDignity(name, p.lon, isDay) : null;
  const dates = /^(Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto)$/.test(name) ? nextDates(name, new Date(), 4) : [];
  const title = { NorthNode: 'The North Node', SouthNode: 'The South Node', Fortune: 'The Part of Fortune', Sun: 'The Sun', Moon: 'The Moon' }[name] || name;
  const d = sheet(title, `
    <div class="pc-top" style="--c:var(--chart-body-${name.toLowerCase()},var(--ui-ink))">${seven ? figure(name, 108) : `<i class="pc-gl">${PLANET_GLYPHS[name] || ''}</i>`}<div><b class="sky-name">${degText(p.lon)}</b><p>${p.retrograde && !/Node/.test(name) ? 'Moving backward' : name === 'Fortune' ? 'A calculated point, not a body' : /Node/.test(name) ? 'Where the Moon’s path crosses the Sun’s' : 'Moving forward'}${p.house ? `, in house ${p.house}` : ''}</p><p class="muted">${chart ? `In this chart, ${fmtDay(at, true)}` : 'Now'}</p></div></div>
    ${dig ? `<p><b>${strengthWord(dig.total)}</b>, ${NUM(dig.total)} by Lilly’s table: ${dig.rows.map(r => `${WHY[r.kind] || r.kind.toLowerCase()} (${NUM(r.score)})`).join(', ')}. ${dig.dispositor && dig.dispositor !== name ? `Its host is ${dig.dispositor}, who rules ${s.name}.` : ''}${chart ? '' : ' Counted for daytime.'}</p>` : ''}
    ${seven ? `<p>${esc(seven.summary)}</p><p class="muted">Rules ${esc(seven.houses.replace(/ \((day|night)\)/g, ' by $1').replace('&', 'and'))}. Exalted at ${esc(seven.exaltation)}.</p>` : MODERN[name] ? `<p class="muted">${name} was ${MODERN[name]}, so Lilly’s book has nothing to say about it.</p>` : ''}
    ${dates.length ? `<h3>Next dates</h3><ul class="dates">${dates.map(e => `<li><time>${fmtDay(e.date)}</time><span>${e.text.charAt(0).toUpperCase() + e.text.slice(1)}, ${fmtTime(e.date)}</span></li>`).join('')}</ul>` : ''}
    <h3>Go to</h3><div class="sheet-links">${planetLinks(name).map(([h, t]) => `<a href="${R(h)}">${t}</a>`).join('')}<a href="${R('pages/signs.html#' + s.name.toLowerCase())}">${SIGN_GLYPHS[s.index]}&nbsp; ${s.name}</a></div>`);
  return d;
}
export { SIGNS };
