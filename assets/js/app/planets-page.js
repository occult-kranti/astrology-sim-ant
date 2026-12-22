// planets-page.js — seven chapters, one per planet, live and from the book.
import { mountChrome } from './shared.js';
import { PLANETS } from '../core/data/planets.js';
import { kameaByPlanet } from '../core/data/kameas.js';
import { castChart } from '../core/astro.js';
import { essentialDignity } from '../core/dignities.js';
import { nextDates, degText, fmtDay, fmtTime } from '../core/sky-facts.js';
import { planetDisc } from '../core/disc.js';
import { artById } from '../core/data/art-credits.js';
import { esc, R } from './chrome.js';
import { lonColor } from '../core/hue.js';
import { strengthWord } from './planet-card.js';
mountChrome('planets');
const $ = id => document.getElementById(id), ORDER = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], c = castChart(new Date(), 51.48, 0), NUM = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), WHY = { Domicile: 'own sign', Exaltation: 'exaltation', Triplicity: 'triplicity', Term: 'term', Face: 'face', Detriment: 'detriment', Fall: 'fall', Peregrine: 'no dignity at all' };
$('pl-nav').innerHTML = ORDER.map(n => `<a href="#${n.toLowerCase()}">${planetDisc(n, c.planets[n].lon, 76)}<span>${n}</span></a>`).join('');
$('pl').innerHTML = ORDER.map(n => { const p = PLANETS[n], q = c.planets[n], d = essentialDignity(n, q.lon, c.isDay), a = artById('planet-' + n.toLowerCase()), k = kameaByPlanet(n), l = n.toLowerCase();
  const asc = [...p.associations.matchAll(/([A-Z][^:.]*): ([^.]*)\./g)].map(m => [m[1], m[2]]);
  return `<article id="${l}" class="pl-a" style="--c:${lonColor(q.lon)}"><header><a class="pl-old" href="${R('pages/gallery.html#' + a.id)}"><img src="${R(`assets/img/ink/${a.id}.webp`)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" loading="lazy"></a><div><h2>${n}</h2><p class="pl-t">${esc(p.title)}</p><p>${esc(p.summary)}</p></div><div class="pl-new">${planetDisc(n, q.lon, 150)}</div></header>
  <div class="pl-now"><p><b>Today</b> ${degText(q.lon)}${q.retrograde ? ', moving backward' : ''}. ${strengthWord(d.total)} here, ${NUM(d.total)}: ${d.rows.map(r => `${WHY[r.kind] || r.kind} ${NUM(r.score)}`).join(', ')}.</p><ul>${nextDates(n, new Date(), 3).map(e => `<li><time>${fmtDay(e.date)}</time> ${esc(e.text)}, ${fmtTime(e.date)}</li>`).join('')}</ul></div>
  <dl class="pl-dl"><dt>Rules</dt><dd>${esc(p.houses)}</dd><dt>Exalted</dt><dd>${esc(p.exaltation)}</dd><dt>Weak in</dt><dd>${esc(p.detriment)}, and falls at ${esc(p.fall)}</dd><dt>Nature</dt><dd>${esc(p.nature)}</dd><dt>Joy</dt><dd>${esc(p.joy)}</dd>${asc.map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(y)}</dd>`).join('')}</dl>
  <div class="pl-two"><div><h3>When it does well</h3><p>${esc(p.wellDignified)}</p></div><div><h3>When it does badly</h3><p>${esc(p.illDignified)}</p></div></div>
  <div class="pl-foot"><table class="pl-k" aria-label="The number square of ${n}"><tbody>${k.rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><div><p>Its number square: every row, column and diagonal adds up to ${k.magicConstant}.</p><div class="sheet-links"><a href="${R('pages/year-tunnel.html#' + l)}">Its year</a><a href="${R('pages/connections.html#' + l)}">All its connections</a><a href="${R('pages/book1/planetary-hours.html')}">Its hours</a><a href="${R('pages/astrocartography.html')}">Its lines on Earth</a><a href="${R('pages/picatrix/kameas.html')}">Its square and sigils</a><a href="${R('pages/incense.html')}">What was burned to it</a><a href="${R('pages/book1/reference.html')}">Lilly’s full chapter</a></div></div></div></article>`; }).join('');
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
