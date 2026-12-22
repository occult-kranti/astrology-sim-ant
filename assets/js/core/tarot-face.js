// tarot-face.js — a plain, geometric face for each of the 78 cards, drawn from
// the correspondences the site already lists. The four suits are the four
// elements in the painter's circle: wands red, cups blue, swords yellow,
// pentacles green. A trump takes the colour of its sign, or stands on black
// when it belongs to a planet. New drawings, not copies of any deck.
import { CIRCLE, inkOn } from './hue.js';
import { SIGNS, SIGN_GLYPHS, PLANET_GLYPHS } from './astro.js';
export const SUIT_COLOR = { wands: '#dc3b2f', cups: '#2a6db9', swords: '#f5ab2e', pentacles: '#3f9b58' };
const EL = { Fire: '#dc3b2f', Water: '#2a6db9', Air: '#f7d046', Earth: '#3f9b58' }, INK = '#17171a', PAPER = '#fffdf7';
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const PIP = {
  wands: (x, y, s) => `<rect x="${x - 4.5 * s}" y="${y - 17 * s}" width="${9 * s}" height="${34 * s}" rx="${4.5 * s}"/>`,
  cups: (x, y, s) => `<path d="M${x - 14 * s} ${y - 9 * s}h${28 * s}a${14 * s} ${14 * s} 0 0 1 ${-28 * s} 0Z"/><rect x="${x - 2 * s}" y="${y + 4 * s}" width="${4 * s}" height="${9 * s}"/>`,
  swords: (x, y, s) => `<path d="M${x} ${y - 18 * s}l${6.5 * s} ${27 * s}h${-13 * s}Z"/><rect x="${x - 10 * s}" y="${y + 11 * s}" width="${20 * s}" height="${4 * s}"/>`,
  pentacles: (x, y, s) => `<circle cx="${x}" cy="${y}" r="${13 * s}"/><circle cx="${x}" cy="${y}" r="${5 * s}" fill="${PAPER}"/>`,
};
const G = { 1: [[60, 96, 2.5]], 2: [[60, 60, 1.35], [60, 134, 1.35]], 3: [[60, 50, 1.15], [60, 97, 1.15], [60, 144, 1.15]], 4: [[36, 64], [84, 64], [36, 130], [84, 130]], 5: [[34, 58], [86, 58], [60, 97], [34, 136], [86, 136]], 6: [[36, 52], [84, 52], [36, 97], [84, 97], [36, 142], [84, 142]], 7: [[36, 52], [84, 52], [60, 75], [36, 98], [84, 98], [36, 143], [84, 143]], 8: [[36, 48], [84, 48], [60, 72], [36, 97], [84, 97], [60, 121], [36, 146], [84, 146]], 9: [[28, 52], [60, 52], [92, 52], [28, 97], [60, 97], [92, 97], [28, 142], [60, 142], [92, 142]], 10: [[28, 44], [60, 58], [92, 44], [28, 86], [92, 86], [28, 128], [60, 100], [92, 128], [60, 144], [60, 144]] };
G[10] = [[26, 46], [60, 46], [94, 46], [43, 80], [77, 80], [26, 114], [60, 114], [94, 114], [43, 148], [77, 148]];
function trump(c) {
  const s = SIGNS.findIndex(n => (n.name || n) === c.astro), p = PLANET_GLYPHS[c.astro] ? c.astro : null, i = s >= 0 ? s : (c.number * 5) % 12;
  const field = s >= 0 ? CIRCLE[s] : p ? INK : EL[c.element] || EL[String(c.astro).split(' ')[0]] || INK, a = CIRCLE[(i + 4) % 12], b = CIRCLE[(i + 6) % 12], t = c.number * 47 * Math.PI / 180, x = 60 + Math.cos(t) * 34, y = 92 + Math.sin(t) * 44, big = CIRCLE[(i + 8) % 12], glyph = s >= 0 ? SIGN_GLYPHS[s] : p ? PLANET_GLYPHS[p] : '';
  const ink = inkOn(b);
  return `<rect width="120" height="200" rx="11" fill="${field}"/><clipPath id="tf"><rect width="120" height="200" rx="11"/></clipPath><g clip-path="url(#tf)"><circle cx="${(120 - x).toFixed(1)}" cy="${(190 - y).toFixed(1)}" r="46" fill="${big}" opacity=".9"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="24" fill="${a}"/><circle cx="60" cy="96" r="34" fill="${b}"/></g><text x="60" y="97" text-anchor="middle" dominant-baseline="central" font-size="42" fill="${ink}" style="font-family:Astro,Ysabeau,sans-serif">${glyph || ROMAN[c.number]}</text><text x="60" y="22" text-anchor="middle" dominant-baseline="central" font-size="19" fill="${inkOn(field)}" style="font-family:Ysabeau,sans-serif">${ROMAN[c.number]}</text>`;
}
function minor(c) {
  const col = SUIT_COLOR[c.suit], pip = PIP[c.suit], n = c.number;
  if (n <= 10) return `<rect width="120" height="200" rx="11" fill="${PAPER}"/><g fill="${col}">${G[n].map(([x, y, s]) => pip(x, y + 6, s || (n < 7 ? 1 : .86))).join('')}</g><text x="14" y="17" text-anchor="middle" dominant-baseline="central" font-size="18" fill="${INK}" style="font-family:Ysabeau,sans-serif">${n}</text>`;
  // courts: one, two, three or four bars over the suit's own shape
  const k = n - 10, half = k % 2 === 0;
  return `<rect width="120" height="200" rx="11" fill="${col}"/><path d="M0 128h120v61a11 11 0 0 1 -11 11H11a11 11 0 0 1 -11 -11Z" fill="${half ? PAPER : INK}"/><circle cx="60" cy="112" r="43" fill="${PAPER}"/><g fill="${col}">${pip(60, 112, 1.75).replace(PAPER, PAPER)}</g><g fill="${inkOn(col)}">${Array.from({ length: k }, (_, i) => `<rect x="${60 - 9 - i * 8}" y="${20 + i * 11}" width="${18 + i * 16}" height="6" rx="3"/>`).join('')}</g>`;
}
let uid = 0;
export function cardSVG(card) { const id = `tf${++uid}`; return `<svg class="tface" viewBox="0 0 120 200" role="img" aria-label="${card.name}">${(card.arcana === 'major' ? trump(card) : minor(card)).replace(/id="tf"/, `id="${id}"`).replace('url(#tf)', `url(#${id})`)}<rect x=".6" y=".6" width="118.8" height="198.8" rx="10.500" fill="none" stroke="#17171a" stroke-opacity=".18"/></svg>`; }
