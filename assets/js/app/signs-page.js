// signs-page.js — twelve signs: star card, ruler, terms and faces drawn to scale.
import { mountChrome } from './shared.js';
import { SIGNS } from '../core/data/signs.js';
import { DOMICILE, DETRIMENT, EXALT_BY_SIGN, TERMS, FACES } from '../core/data/dignities-data.js';
import { DECAN_FACES } from '../core/data/decan-faces.js';
import { castChart, signOf, PLANET_GLYPHS, skyPosition } from '../core/astro.js';
import { bodyEvents, fmtDay } from '../core/sky-facts.js';
import { artById } from '../core/data/art-credits.js';
import { openPlanet } from './planet-card.js';
import { esc, R } from './chrome.js';
import { signDisc, planetDisc } from '../core/disc.js';
import { signColor, inkOn } from '../core/hue.js';
mountChrome('signs');
const $ = id => document.getElementById(id), SEVEN = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], now = new Date(), c = castChart(now, 51.48, 0), col = p => `var(--chart-body-${p.toLowerCase()})`;
const sun = bodyEvents('Sun', new Date(+now - 40 * 864e5), new Date(+now + 372 * 864e5)), enters = i => sun.find(e => e.sign === i && +e.date > +now - 31 * 864e5)?.date;
$('sg-nav').innerHTML = SIGNS.map(s => `<a href="#${s.name.toLowerCase()}">${signDisc(SIGNS.indexOf(s), 52)}<span>${s.name}</span></a>`).join('');
$('sg').innerHTML = SIGNS.map((s, i) => { const l = s.name.toLowerCase(), a = artById('sign-' + l), here = SEVEN.filter(b => signOf(c.planets[b].lon).index === i), ex = EXALT_BY_SIGN[i], e = enters(i), n = signOf(skyPosition('Sun', now).lon).index === i;
  return `<article id="${l}" class="sg-a" data-e="${s.element}" style="--s:${signColor(i)};--so:${inkOn(signColor(i))}"><a class="sg-pic" href="${R('pages/gallery.html#' + a.id)}"><img src="${R('assets/img/art/' + a.file)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" loading="lazy" decoding="async"></a><div class="sg-tx"><h2>${s.name}</h2><p class="pl-t">${s.element}, ${s.mode.toLowerCase()}, ruled by <button type="button" class="lk" data-p="${DOMICILE[i]}">${DOMICILE[i]}</button></p>
  <p>${n ? 'The Sun is here now.' : e ? `The Sun arrives on ${fmtDay(e)}.` : ''} ${here.length ? `Here today: ${here.map(b => `<button type="button" class="lk" data-p="${b}" >${planetDisc(b, c.planets[b].lon, 30)}${b}</button>`).join(' ')}` : 'None of the seven is here today.'}</p>
  <dl class="pl-dl"><dt>Exalts</dt><dd>${ex ? ex.planet.replace(/([a-z])Node/, '$1 Node') : 'nobody'}</dd><dt>Hard on</dt><dd>${DETRIMENT[i]}</dd><dt>Body</dt><dd>${esc(s.body)}</dd><dt>Places</dt><dd>${esc(s.places)}</dd><dt>Countries</dt><dd>${esc(s.countries)}</dd></dl>
  <div class="sg-bars" role="img" aria-label="Terms: ${TERMS[i].map(t => `${t[0]} from ${t[1]} to ${t[2]}`).join(', ')}. Faces: ${FACES[i].join(', ')}."><div class="sg-b">${TERMS[i].map(t => `<span style="flex:${t[2] - t[1]};--c:${col(t[0])}">${PLANET_GLYPHS[t[0]]}<small>${t[2]}</small></span>`).join('')}</div><div class="sg-b is-f">${FACES[i].map(p => `<span style="flex:10;--c:${col(p)}">${PLANET_GLYPHS[p]}</span>`).join('')}</div></div>
  <details><summary>Lilly’s person, and the three faces</summary><p>${esc(s.description)}</p><ol>${DECAN_FACES.filter(f => f.signIndex === i).map(f => `<li>${esc(f.image)}</li>`).join('')}</ol><p class="muted">The three images are Agrippa’s, 1533.</p></details>
  <div class="sheet-links"><a href="${R('pages/connections.html#' + l)}">All its connections</a><a href="${R('pages/planets.html#' + DOMICILE[i].toLowerCase())}">${DOMICILE[i]}</a><a href="${R('pages/banquet.html')}">Its Christmas dish</a></div></div></article>`; }).join('');
$('sg').onclick = e => { const b = e.target.closest('[data-p]'); if (b) openPlanet(b.dataset.p); };
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
