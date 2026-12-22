// gallery.js — every old picture on the site, with where it is and why we may show it.
import { mountChrome } from './shared.js';
import { ART } from '../core/data/art-credits.js';
import { esc, R } from './chrome.js';
mountChrome('gallery');
const $ = id => document.getElementById(id), groups = [...new Set(ART.map(a => a.group))]; let open = null;
$('gl').innerHTML = groups.map(g => `<section><h2>${esc(g)}</h2><div class="gl-row">${ART.filter(a => a.group === g).map(a => `<button type="button" class="gl-i" id="${a.id}" style="--r:${(a.w / a.h).toFixed(3)}" aria-label="${esc(a.title)}"><img src="${R('assets/img/art/' + a.file)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" loading="lazy" decoding="async"><span>${esc(a.short)}</span></button>`).join('')}</div></section>`).join('');
async function show(id, focus = true) { const a = ART.find(x => x.id === id); if (!a) return; open?.close(); const { sheet } = await import('./sky-now.js'); open = sheet(a.title, `<img class="gl-big" src="${R('assets/img/art/' + a.file)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}"><p>${esc(a.story)}</p><dl><dt>Made by</dt><dd>${esc(a.maker)}</dd>${a.date ? `<dt>When</dt><dd>${esc(a.date)}</dd>` : ''}<dt>Held by</dt><dd>${esc(a.holder)}</dd><dt>License</dt><dd>${esc(a.licence)}</dd></dl><p><a href="${esc(a.source)}" target="_blank" rel="noopener">Source page</a></p>`, { cls: 'is-wide' }); }
$('gl').onclick = e => { const b = e.target.closest('.gl-i'); if (b) show(b.id); };
if (location.hash.length > 1 && ART.some(a => a.id === location.hash.slice(1))) { const b = document.getElementById(location.hash.slice(1)); b?.scrollIntoView({ block: 'center' }); show(b.id); }
