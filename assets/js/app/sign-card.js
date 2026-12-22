// sign-card.js — the same card, for a sign.
import { SIGNS } from '../core/data/signs.js';
import { PLANET_GLYPHS, bodyPosition, signOf } from '../core/astro.js';
import { DOMICILE, DETRIMENT, EXALT_BY_SIGN } from '../core/data/dignities-data.js';
import { artById } from '../core/data/art-credits.js';
import { R, esc } from './chrome.js';
import { sheet } from './sky-now.js';
const SEVEN = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
export function openSign(i) {
  const s = SIGNS[i], l = s.name.toLowerCase(), a = artById('sign-' + l), now = new Date(), here = SEVEN.filter(b => signOf(bodyPosition(b, now).lon).index === i), ex = EXALT_BY_SIGN[i], exName = typeof ex === 'string' ? ex : ex?.planet;
  const d = sheet(s.name, `${a ? `<a href="${R('pages/gallery.html#' + a.id)}"><img class="card-art" src="${R('assets/img/art/' + a.file)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}"></a>` : ''}
    <dl><dt>Ruler</dt><dd>${DOMICILE[i]}</dd>${exName ? `<dt>Exalted here</dt><dd>${exName}</dd>` : ''}<dt>In detriment here</dt><dd>${DETRIMENT[i]}</dd><dt>Kind</dt><dd>${s.element}, ${s.mode.toLowerCase()}</dd><dt>Lilly’s words</dt><dd>${esc(s.quality)}</dd><dt>In it now</dt><dd>${here.length ? here.map(b => `${PLANET_GLYPHS[b]} ${b}`).join(', ') : 'none of the seven'}</dd></dl>
    <div class="sheet-links"><a href="${R('pages/signs.html#' + l)}">More on ${s.name}</a><a href="${R('pages/planets.html#' + DOMICILE[i].toLowerCase())}">${DOMICILE[i]}</a><a href="${R('pages/picatrix/faces.html')}">Its three faces</a><a href="${R('pages/connections.html#' + l)}">Everything linked to it</a></div>`);
  return d;
}
