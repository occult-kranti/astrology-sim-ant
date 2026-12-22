// web-graph.js — what is linked to what, and who says so. Every thread names
// its source, and sources are never blended: Lilly's rulerships, the Picatrix's
// metals and stones, Agrippa's squares, the Golden Dawn's letters and cards, and the geomancers'
// figures are different people's ideas laid side by side.
import { SIGNS as S } from './data/signs.js';
import { HOUSES } from './data/houses.js';
import { DOMICILE, DETRIMENT, EXALTATION, DAY_RULERS, JOYS } from './data/dignities-data.js';
import { PLANETARY_MAGIC } from './data/planetary-magic.js';
import { KAMEAS } from './data/kameas.js';
import { SEPHIROTH, PATHS } from './data/kabbalah-data.js';
import { GEOMANTIC_FIGURES } from './data/geomantic-figures.js';
import { PLANET_GLYPHS } from './astro.js';
export const SOURCES = { lilly: ['Lilly, 1647', '#98291b'], agrippa: ['Agrippa, 1533', '#3f6b38'], picatrix: ['Picatrix', '#2c5674'], gd: ['Golden Dawn, 1890s', '#5f417f'], geo: ['Geomancy', '#8a5a0c'] };
export const TYPES = { planet: 'Planets', sign: 'Signs', house: 'Houses', day: 'Days', metal: 'Metals', stone: 'Stones', square: 'Number squares', sphere: 'The Tree', card: 'Cards and letters', figure: 'Geomantic figures' };
const SEVEN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const id = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function buildGraph() {
  const nodes = new Map(), edges = [];
  const add = (i, type, label, glyph, page) => { if (!nodes.has(i)) nodes.set(i, { id: i, type, label, glyph, page, links: [] }); return i; };
  const link = (a, b, ab, ba, src) => { if (!nodes.has(a) || !nodes.has(b)) return; const e = { a, b, ab, ba, src }; edges.push(e); nodes.get(a).links.push(e); nodes.get(b).links.push(e); };
  SEVEN.forEach(p => add(id(p), 'planet', p, PLANET_GLYPHS[p], `pages/planets.html#${id(p)}`));
  S.forEach(s => add(id(s.name), 'sign', s.name, s.glyph, `pages/signs.html#${id(s.name)}`));
  HOUSES.forEach(h => add('house-' + h.n, 'house', `House ${h.n}`, String(h.n), `pages/houses.html#h${h.n}`));
  DAYS.forEach((d, i) => { add(id(d), 'day', d, d.slice(0, 2), 'pages/book1/planetary-hours.html'); link(id(DAY_RULERS[i]), id(d), 'rules', 'is ruled by', 'lilly'); });
  S.forEach((s, i) => { link(id(DOMICILE[i]), id(s.name), 'rules', 'is ruled by', 'lilly'); link(id(DETRIMENT[i]), id(s.name), 'is in detriment in', 'is the detriment of', 'lilly'); });
  for (const [p, e] of Object.entries(EXALTATION)) if (SEVEN.includes(p)) { link(id(p), id(S[e.sign].name), 'is exalted in', 'exalts', 'lilly'); link(id(p), id(S[(e.sign + 6) % 12].name), 'falls in', 'is the fall of', 'lilly'); }
  for (const [p, h] of Object.entries(JOYS)) link(id(p), 'house-' + h, 'has its joy in', 'is the joy of', 'lilly');
  HOUSES.forEach((h, i) => link('house-' + h.n, id(S[i].name), 'goes with', 'goes with', 'lilly'));
  for (const p of SEVEN) { const m = PLANETARY_MAGIC[p]; if (!m) continue;
    const metal = String(m.metal || '').split(/[,;(/]/)[0].trim(); if (metal) { add('m-' + id(metal), 'metal', metal[0].toUpperCase() + metal.slice(1), metal.slice(0, 2), 'pages/picatrix/correspondences.html'); link(id(p), 'm-' + id(metal), 'has the metal', 'is the metal of', 'picatrix'); }
    for (const st of String(m.stone || '').split(/[,;/]| or /).map(x => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean).slice(0, 3)) { add('s-' + id(st), 'stone', st[0].toUpperCase() + st.slice(1), '◆', 'pages/picatrix/correspondences.html'); link(id(p), 's-' + id(st), 'has the stone', 'is a stone of', 'picatrix'); } }
  KAMEAS.forEach(k => { add('k-' + id(k.planet), 'square', `Square of ${k.order}`, `${k.order}²`, 'pages/picatrix/kameas.html'); link(id(k.planet), 'k-' + id(k.planet), 'has the number square', 'belongs to', 'agrippa'); });
  SEPHIROTH.forEach(s => { add('t-' + s.key, 'sphere', s.name, String(s.num), 'pages/kabbalah.html'); if (s.planet) link(id(s.planet), 't-' + s.key, 'sits at', 'is the sphere of', 'gd'); });
  PATHS.forEach(q => { const n = 'c-' + q.gdTrump.id; add(n, 'card', q.gdTrump.name, q.letter.char, 'pages/tarot.html'); link(n, 't-' + SEPHIROTH[q.from - 1].key, 'leads from', 'opens on', 'gd'); link(n, 't-' + SEPHIROTH[q.to - 1].key, 'leads to', 'is reached by', 'gd'); const t = id(q.correspondence); if (nodes.has(t)) link(n, t, 'is the card of', 'has the card', 'gd'); });
  GEOMANTIC_FIGURES.forEach(f => { const n = 'g-' + id(f.key); add(n, 'figure', f.latin, '⁘', 'pages/geomancy.html'); if (nodes.has(id(f.planet))) link(n, id(f.planet), 'belongs to', 'has the figure', 'geo'); if (nodes.has(id(f.sign))) link(n, id(f.sign), 'is placed in', 'has the figure', 'geo'); });
  return { nodes, edges };
}
