// connections.js — the web page: pick a thing, see everything tied to it.
import { mountChrome } from './shared.js';
import { buildGraph, SOURCES, TYPES } from '../core/web-graph.js';
import { ITEMS, withTag } from '../core/data/atlas-map.js';
import { esc, R, store } from './chrome.js';
mountChrome('connections');
const $ = id => document.getElementById(id), g = buildGraph(), N = i => g.nodes.get(i); let sel = null, api = null, flat = store.get('wb:dim') === 'flat', src = null;
const glyph = n => `<i data-t="${n.type}">${esc(n.glyph)}</i>`;
const other = (e, i) => e.a === i ? [e.ab, e.b] : [e.ba, e.a];
const PAGES = { planet: 'planets', sign: 'signs', house: 'houses' };
function panel() {
  const n = sel && N(sel);
  if (!n) { $('wc-panel').innerHTML = `<h2>Pull a thread</h2><p>Tap any point, or start from one of these.</p><div class="sheet-links">${['venus', 'saturn', 'leo', 'house-7', 't-tiphareth', 'c-the-star', 'friday', 'g-puella'].map(i => `<button type="button" class="chiplink" data-i="${i}">${glyph(N(i))}&nbsp; ${esc(N(i).label)}</button>`).join('')}</div><p class="muted">${g.nodes.size} things and ${g.edges.length} threads between them.</p>`; return; }
  const by = {}; for (const e of n.links) (by[e.src] ??= []).push(other(e, n.id));
  const pages = [...withTag(n.type === 'planet' && ITEMS.some(i => i.tags.includes(n.id)) ? n.id : ''), ...withTag(PAGES[n.type] || 'none')].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6);
  $('wc-panel').innerHTML = `<p class="wc-type">${TYPES[n.type]}</p><h2>${glyph(n)} ${esc(n.label)}</h2><p><a class="chiplink" href="${R(n.page)}">Open its page</a> <button type="button" class="chiplink" data-i="">Let go</button></p>${Object.entries(by).map(([s, l]) => `<section style="--s:${SOURCES[s][1]}"><h3>${SOURCES[s][0]}</h3><ul>${l.map(([w, i]) => `<li><span>${w}</span> <button type="button" class="lk" data-i="${i}">${glyph(N(i))} ${esc(N(i).label)}</button></li>`).join('')}</ul></section>`).join('')}${pages.length ? `<h3>Tools that use ${n.type === 'planet' ? 'planets' : n.type + 's'}</h3><div class="sheet-links">${pages.map(p => `<a href="${R(p.href)}">${esc(p.title)}</a>`).join('')}</div>` : ''}`;
}
function drawFlat() {
  const n = sel ? N(sel) : N('sun'), l = n.links.filter(e => !src || e.src === src), W = 720, H = 620, cx = W / 2, cy = H / 2, k = l.length || 1;
  $('wc-flat').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(n.label)} and the ${k} things tied to it">${l.map((e, i) => { const a = i / k * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * 268, y = cy + Math.sin(a) * 232, [w, id] = other(e, n.id), m = N(id), c = SOURCES[e.src][1]; return `<path d="M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${c}" stroke-width="2"/><g data-i="${id}" class="wc-n" tabindex="0" role="button" aria-label="${esc(w + ' ' + m.label)}"><rect x="${(x - 66).toFixed(1)}" y="${(y - 25).toFixed(1)}" width="132" height="50" rx="25" fill="var(--ui-surface)" stroke="${c}"/><text x="${x.toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" class="a">${esc(m.label)}</text><text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" text-anchor="middle" class="b">${esc(w)}</text></g>`; }).join('')}<circle cx="${cx}" cy="${cy}" r="58" fill="var(--ui-surface-2)" stroke="var(--ui-ink)" stroke-width="2"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" class="c">${esc(n.label)}</text></svg>`;
}
function pick(i, push = true) { sel = i || null; panel(); api?.pick(sel); if (flat) drawFlat(); $('wc-find').value = sel || ''; if (push) try { history.replaceState(null, '', sel ? '#' + sel : location.pathname + location.search); } catch { /* fine */ } }
async function show() {
  $('wc-3d').setAttribute('aria-pressed', String(!flat)); $('wc-2d').setAttribute('aria-pressed', String(flat)); $('wc-stage').hidden = flat; $('wc-flat').hidden = !flat;
  if (flat) { api?.destroy(); api = null; return drawFlat(); }
  try { const s = await import('./three/stage.js'); if (!s.hasWebGL()) throw 0; const { buildWeb } = await import('./three/web.js'); api = buildWeb($('wc-stage'), g, { onPick: i => pick(i) }); if (sel) api.pick(sel); } catch (e) { console.warn(e); flat = true; show(); }
}
$('wc-find').innerHTML = '<option value="">Find something…</option>' + Object.entries(TYPES).map(([t, l]) => `<optgroup label="${l}">${[...g.nodes.values()].filter(n => n.type === t).map(n => `<option value="${n.id}">${esc(n.label)}</option>`).join('')}</optgroup>`).join('');
$('wc-find').onchange = e => pick(e.target.value);
$('wc-panel').onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { pick(b.dataset.i); $('wc-panel').scrollTop = 0; } };
$('wc-flat').onclick = e => { const b = e.target.closest('[data-i]'); if (b) pick(b.dataset.i); }; $('wc-flat').onkeydown = e => { const b = e.target.closest('[data-i]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(b.dataset.i); } };
$('wc-src').innerHTML = `<button type="button" data-s="" aria-pressed="true">Everyone</button>` + Object.entries(SOURCES).map(([k, [l, c]]) => `<button type="button" data-s="${k}" aria-pressed="false" style="--c:${c}">${l}</button>`).join('');
$('wc-src').onclick = e => { const b = e.target.closest('button'); if (!b) return; src = b.dataset.s || null; $('wc-src').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); api?.source(src); if (flat) drawFlat(); };
$('wc-3d').onclick = () => { flat = false; store.set('wb:dim', '3d'); show(); }; $('wc-2d').onclick = () => { flat = true; store.set('wb:dim', 'flat'); show(); };
const h = location.hash.slice(1); if (N(h)) sel = h; panel(); $('wc-find').value = sel || ''; show();
new MutationObserver(() => { if (api) show(); }).observe(document.documentElement, { attributeFilter: ['data-ui-theme'] });
