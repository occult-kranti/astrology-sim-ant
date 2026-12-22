// tarot-face.js — a printed face for each of the 78 cards: black line, a little
// hand-coloring, a ruled border. A trump that belongs to a sign or a planet
// carries that sign's or planet's own old print; the others get a sunburst.
// The suits are drawn as a card-maker cuts them: staves, cups, swords, coins.
// New layouts, not copies of any deck.
import { CIRCLE } from './hue.js';
import { SIGNS, SIGN_GLYPHS, PLANET_GLYPHS } from './astro.js';
export const SUIT_COLOR = { wands: '#cb7460', cups: '#7699ab', swords: '#d8b160', pentacles: '#86a487' };
const EL = { Fire: '#cb7460', Water: '#7699ab', Air: '#d2bf76', Earth: '#86a487' }, INK = '#24170e', PAPER = '#f3e7cd', RED = '#98291b';
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const FONT = "font-family:Title Page,Libre Caslon Text,Georgia,serif", plate = id => new URL(`../../img/ink/${id}.webp`, import.meta.url).href;
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="${(1.5 / Math.max(.8, s ** .6)).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
const PIP = {
  wands: c => `<path d="M-3 17C-4 6 -2.500 -6 -3.500 -17C-1 -19.500 2 -19 3.500 -17C2.500 -6 4 6 3 17C1 19 -1.500 19 -3 17Z" fill="${c}"/><path d="M-3 -4C-9 -5 -10 -10 -9 -13C-5 -12 -3 -9 -3 -4ZM3 4C9 3 10 -2 9 -5C5 -4 3 -1 3 4Z" fill="#86a487"/><path d="M1 -13V-5M1.500 -1V9M0 12V15" fill="none" stroke-width=".8"/>`,
  cups: c => `<path d="M-12 -13H12C12 -2 7 3 2 4V10C5 11 8 12 8 15H-8C-8 12 -5 11 -2 10V4C-7 3 -12 -2 -12 -13Z" fill="${c}"/><ellipse cx="0" cy="-13" rx="12" ry="3" fill="${PAPER}"/><path d="M4 -8C4 -3 3 0 1 1.500M7 -8C7 -4 6 -2 4 0M9.500 -8.500V-6" fill="none" stroke-width=".8"/>`,
  swords: c => `<path d="M0 -20L3 -15V7H-3V-15Z" fill="${PAPER}"/><path d="M0 -17V7" fill="none" stroke-width=".8"/><path d="M-9 7Q0 10 9 7V10.500Q0 13.500 -9 10.500Z" fill="${c}"/><path d="M-1.800 12.200H1.800V17H-1.800Z" fill="${c}"/><circle cx="0" cy="19" r="2.400" fill="${c}"/>`,
  pentacles: c => `<circle r="13" fill="${c}"/><circle r="10.500" fill="${PAPER}"/><path d="M0 -9.500L5.600 7.700L-9 -2.900H9L-5.600 7.700Z" fill="none" stroke-width="1.100"/><path d="M8 10.200A13 13 0 0 0 12.900 1M5 12A13 13 0 0 0 12.600 3" fill="none" stroke-width=".8"/>`,
};
const G = { 1: [[60, 98, 2.6]], 2: [[60, 62, 1.45], [60, 136, 1.45]], 3: [[60, 54, 1.2], [60, 100, 1.2], [60, 146, 1.2]], 4: [[38, 68], [82, 68], [38, 132], [82, 132]], 5: [[36, 60], [84, 60], [60, 100], [36, 140], [84, 140]], 6: [[38, 54], [82, 54], [38, 100], [82, 100], [38, 146], [82, 146]], 7: [[38, 54], [82, 54], [60, 77], [38, 100], [82, 100], [38, 146], [82, 146]], 8: [[38, 52], [82, 52], [60, 76], [38, 100], [82, 100], [60, 124], [38, 148], [82, 148]], 9: [[30, 54], [60, 54], [90, 54], [30, 100], [60, 100], [90, 100], [30, 146], [60, 146], [90, 146]], 10: [[28, 50], [60, 50], [92, 50], [44, 83], [76, 83], [28, 116], [60, 116], [92, 116], [44, 149], [76, 149]] };
const word = (t, x, y, s, c = INK) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${s}" fill="${c}" style="${FONT}">${t}</text>`;
const rays = (cx, cy, r0, r1, n) => `<path d="${Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, q = i % 2 ? r1 : r0 + (r1 - r0) * .62; return `M${(cx + r0 * Math.cos(a)).toFixed(1)} ${(cy + r0 * Math.sin(a)).toFixed(1)}L${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`; }).join('')}" stroke="${INK}" stroke-width=".9"/>`;
const ruled = (y0, y1, x0, x1, g = 2.6) => { let d = ''; for (let y = y0; y <= y1; y += g) d += `M${x0} ${y.toFixed(1)}H${x1}`; return `<path d="${d}" stroke="${INK}" stroke-width=".6" opacity=".7"/>`; };
function trump(c) {
  const s = SIGNS.findIndex(n => (n.name || n) === c.astro), p = PLANET_GLYPHS[c.astro] ? c.astro : null, wash = s >= 0 ? CIRCLE[s] : p ? CIRCLE[(c.number * 5) % 12] : EL[c.element] || EL[String(c.astro).split(' ')[0]] || '#d2bf76', glyph = s >= 0 ? SIGN_GLYPHS[s] : p ? PLANET_GLYPHS[p] : '';
  const pic = s >= 0 ? plate('sign-' + (SIGNS[s].name || SIGNS[s]).toLowerCase()) : p && /Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn/.test(p) ? plate('planet-' + p.toLowerCase()) : '';
  const name = c.name.replace(/^The /, ''), art = pic
    ? `<rect x="10" y="30" width="100" height="134" fill="${wash}" opacity=".42"/><image href="${pic}" x="10" y="30" width="100" height="134" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:multiply"/>`
    : `<rect x="10" y="30" width="100" height="134" fill="${wash}" opacity=".5"/>${ruled(132, 162, 11, 109)}${rays(60, 94, 27, 60, 48).replace('<path', `<path clip-path="url(#tf)"`)}<circle cx="60" cy="94" r="25" fill="${PAPER}" stroke="${INK}" stroke-width="1.600"/><circle cx="60" cy="94" r="21.500" fill="none" stroke="${INK}" stroke-width=".7"/>${word(ROMAN[c.number], 60, 95, 24)}`;
  return `<clipPath id="tf"><rect x="10" y="30" width="100" height="102"/></clipPath>${art}<rect x="10" y="30" width="100" height="134" fill="none" stroke="${INK}" stroke-width="1.300"/>${word(ROMAN[c.number], 60, 19, 17, RED)}${word(name, 60, 180, Math.min(16.500, 175 / Math.max(6, name.length) * 1.18).toFixed(1))}${glyph ? `<text x="98" y="19" text-anchor="middle" dominant-baseline="central" font-size="14" fill="${INK}" style="font-family:Astro">${glyph}</text>` : ''}`;
}
function minor(c) {
  const col = SUIT_COLOR[c.suit], pip = PIP[c.suit](col), n = c.number;
  if (n <= 10) return `${n === 1 ? rays(60, 98, 50, 78, 64).replace('<path', '<path opacity=".5"') : ''}${G[n].map(([x, y, s]) => at(x, y, s || (n < 7 ? 1.06 : .9), pip)).join('')}${word(n === 1 ? 'A' : n, 17, 20, 16, RED)}<g transform="rotate(180 60 100)">${word(n === 1 ? 'A' : n, 17, 20, 16, RED)}</g>`;
  // courts: the suit's own mark as an emblem, with a coronet that grows with rank
  const k = n - 10, crown = `<path d="M${60 - 10 - k * 4} 50L${60 - 13 - k * 4} ${40 - k * 2}${Array.from({ length: k + 1 }, (_, i) => { const w = (26 + k * 8) / (k + 1), x = 60 - 13 - k * 4 + i * w; return `L${(x + w / 2).toFixed(1)} 45L${(x + w).toFixed(1)} ${40 - k * 2}`; }).join('')}L${60 + 10 + k * 4} 50Z" fill="#d2bf76" stroke="${INK}" stroke-width="1.300" stroke-linejoin="round"/>`;
  return `<rect x="10" y="30" width="100" height="134" fill="${col}" opacity=".34"/>${ruled(126, 162, 11, 109)}<circle cx="60" cy="100" r="42" fill="${PAPER}" stroke="${INK}" stroke-width="1.600"/><circle cx="60" cy="100" r="38" fill="none" stroke="${INK}" stroke-width=".7"/>${at(60, 100, 1.75, pip)}${crown}<rect x="10" y="30" width="100" height="134" fill="none" stroke="${INK}" stroke-width="1.300"/>${word(c.name.split(' of ')[0], 60, 180, 16.500)}${word(c.suit[0].toUpperCase() + c.suit.slice(1), 60, 19, 13.5, RED)}`;
}
let uid = 0;
export function cardSVG(card) { const id = `tf${++uid}`; return `<svg class="tface" viewBox="0 0 120 200" role="img" aria-label="${card.name}" style="isolation:isolate"><rect width="120" height="200" rx="4" fill="${PAPER}"/>${(card.arcana === 'major' ? trump(card) : minor(card)).replace(/id="tf"/, `id="${id}"`).replace('url(#tf)', `url(#${id})`)}<rect x=".7" y=".7" width="118.600" height="198.600" rx="3.500" fill="none" stroke="${INK}" stroke-width="1.400"/><rect x="4" y="4" width="112" height="192" fill="none" stroke="${INK}" stroke-width=".7"/></svg>`; }
