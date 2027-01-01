// face.js — the Tarot site's own deck: all 78 faces and the back, drawn in the manner of
// ancient Egyptian painting. Flat colour inside a dark line, figures in profile with the
// shoulders square, everything standing on a ground line, a block border round the card.
// The subjects are the old tarot's, told with Egypt's gods and signs. New drawings, made
// for this site: not copies of any deck.
import { KIT, person, PARTS, PIP, SUIT_COLOR } from './face-kit.js';
export { SUIT_COLOR };
import { TRUMPS, SHOWS } from './face-trumps.js';

const { INK, PAPER, SAND, LAPIS, FAIENCE, MALACHITE, CARNELIAN, GOLD, WHITE, NIGHT, f, g, sh, ln, dbl, circ, word, star } = KIT;
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const GRID = {
  1: [[60, 94, 2.25]], 2: [[60, 63, 1.4], [60, 129, 1.4]], 3: [[60, 52, 1.12], [60, 96, 1.12], [60, 140, 1.12]],
  4: [[40, 64, 1.15], [80, 64, 1.15], [40, 128, 1.15], [80, 128, 1.15]], 5: [[38, 58, 1.05], [82, 58, 1.05], [60, 96, 1.05], [38, 134, 1.05], [82, 134, 1.05]],
  6: [[40, 52], [80, 52], [40, 96], [80, 96], [40, 140], [80, 140]], 7: [[36, 52, .92], [84, 52, .92], [60, 74, .92], [36, 96, .92], [84, 96, .92], [36, 140, .92], [84, 140, .92]],
  8: [[36, 49, .86], [84, 49, .86], [60, 72.5, .86], [36, 96, .86], [84, 96, .86], [60, 119.5, .86], [36, 143, .86], [84, 143, .86]],
  9: [[33, 52, .92], [60, 52, .92], [87, 52, .92], [33, 96, .92], [60, 96, .92], [87, 96, .92], [33, 140, .92], [60, 140, .92], [87, 140, .92]],
  10: [[35, 47, .78], [85, 47, .78], [60, 63, .78], [35, 80, .78], [85, 80, .78], [35, 112, .78], [85, 112, .78], [60, 129, .78], [35, 145, .78], [85, 145, .78]],
};

// Staves and swords stand in rows like a fence, as the old card-makers set them, instead of being scattered like cups and discs.
const rows = (n, dx = 0) => { const r = n <= 3 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)], s = n === 3 ? 1.8 : n < 3 ? 2.1 : n >= 7 ? 1.18 : 1.3; return r.flatMap((k, j) => Array.from({ length: k }, (_, i) => [60 + dx * s + (i - (k - 1) / 2) * Math.min(78 / Math.max(1, k - 1), 14 * s + (n <= 3 ? 5 : 8)), r.length === 1 ? 97 : j ? 131 : 65, s])); };

// ---- the card: paper, a block border, a label above and below, and a window for the picture ----
const BLOCKS = [LAPIS, GOLD, CARNELIAN, GOLD, MALACHITE, GOLD];
function border() {
  const d = BLOCKS.map(() => ''), put = (i, x, y, w, h) => { d[i % BLOCKS.length] += `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`; };
  const nx = 16, px = 104 / nx, ny = 27, py = 184 / ny;
  for (let i = 0; i < nx; i++) { put(i, 8 + i * px + .7, 4, px - 1.4, 3.6); put(i + 3, 8 + i * px + .7, 192.4, px - 1.4, 3.6); }
  for (let i = 0; i < ny; i++) { put(i + 1, 4, 8 + i * py + .7, 3.6, py - 1.4); put(i + 4, 112.4, 8 + i * py + .7, 3.6, py - 1.4); }
  return `<g stroke="none">${d.map((p, i) => i === 1 ? `<path d="${p}${d[3]}${d[5]}" fill="${GOLD}"/>` : i % 2 ? '' : `<path d="${p}" fill="${BLOCKS[i]}"/>`).join('')}<path d="M4 4h3.6v3.6h-3.6zM112.4 4h3.6v3.6h-3.6zM4 192.4h3.6v3.6h-3.6zM112.4 192.4h3.6v3.6h-3.6z" fill="${INK}"/></g><rect x="8.6" y="8.6" width="102.800" height="182.800" fill="none" stroke="${INK}" stroke-width=".7"/>`;
}
const BORDER = border();
const cartouche = (x, y, w, h, fill = PAPER) => `<rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${w}" height="${h}" rx="${f(h / 2)}" fill="${fill}" stroke="${INK}" stroke-width=".9"/><path d="M${f(x + w / 2 + 1.6)} ${f(y - h / 2 + .6)}V${f(y + h / 2 - .6)}" stroke="${INK}" stroke-width="1.1"/>`;
const fit = (t, max, per) => Math.min(max, per / Math.max(5, t.length)).toFixed(1);

function trump(c, id) {
  const name = c.name.replace(/^The /, ''), paint = TRUMPS[c.id];
  const num = ROMAN[c.number], w = 23 + num.length * 2.6;
  return { top: cartouche(59.2, 18.4, w, 12.6) + word(num, 59.2, 18.7, 10.5, CARNELIAN) + star(f(59.2 - w / 2 - 8), 18.4, 3.2, GOLD) + star(f(61.2 + w / 2 + 8), 18.4, 3.2, GOLD), art: paint ? paint(id) : '', foot: word(name, 60, 178.6, fit(name, 14.5, 140)) };
}
const WASH = { wands: '#f0cfa4', cups: '#cfe0dc', swords: '#efe3b4', pentacles: '#dbe3bf' };
const BAND = {   // a strip of each suit's own ground under its cards: flame, water, stars, field
  wands: `<path d="M11 166V161${Array.from({ length: 14 }, (_, i) => `l3.5 -3.4l3.5 3.400`).join('')}V166Z" fill="${CARNELIAN}" stroke="${INK}" stroke-width=".6"/>`,
  cups: `<rect x="11" y="159" width="98" height="7" fill="${FAIENCE}" stroke="${INK}" stroke-width=".6"/><path d="M11 161.400${'l3.5 -1.6l3.5 1.600'.repeat(14)}M11 164.200${'l3.5 -1.6l3.5 1.600'.repeat(14)}" fill="none" stroke="${PAPER}" stroke-width=".7"/>`,
  swords: `<rect x="11" y="159" width="98" height="7" fill="${NIGHT}" stroke="${INK}" stroke-width=".6"/><g stroke="none">${Array.from({ length: 9 }, (_, i) => star(17 + i * 10.75, 162.5, 2.4, GOLD)).join('')}</g>`,
  pentacles: `<rect x="11" y="159" width="98" height="7" fill="${MALACHITE}" stroke="${INK}" stroke-width=".6"/><path d="${Array.from({ length: 16 }, (_, i) => `M${14 + i * 6.2} 166v-5m-1.6 1.400l1.6 1.600l1.6 -1.6`).join('')}" fill="none" stroke="${GOLD}" stroke-width=".8"/>`,
};
function minor(c, id) {
  const suit = c.suit, n = c.number, pip = PIP[suit]();
  const wash = `<rect x="11" y="28" width="98" height="138" fill="${WASH[suit]}"/>`;
  if (n <= 10) {
    const ace = n === 1 ? g(PARTS.wingedDisc(), 60, 42, .92) + g(PARTS.lotus(), 60, 158, 1.5) + g(PARTS.bud(), 38, 158, 1.2) + g(PARTS.bud(), 82, 158, 1.2, true) : '';
    return { top: cartouche(59.2, 18.4, 22, 12.6) + word(n === 1 ? 'A' : n, 59.2, 18.7, 11, CARNELIAN) + at(32, 18.4, .32, pip) + at(86, 18.4, .32, pip), art: wash + (n === 1 ? '' : BAND[suit]) + ace + (n > 1 && suit === 'wands' ? rows(n) : n > 1 && suit === 'swords' ? rows(n, -3.5) : GRID[n]).map(([x, y, s]) => at(x, n === 1 ? y + 4 : y - (n > 1 ? 3 : 0), s || 1, pip)).join(''), foot: word(c.name.replace(/^.* of /, ''), 60, 178.6, 14) };
  }
  return { top: cartouche(59.2, 18.4, 22, 12.6) + at(59.2, 18.4, .27, pip) + star(38, 18.4, 3.2, GOLD) + star(81, 18.4, 3.2, GOLD), art: wash + COURT[n](suit, pip, id), foot: word(c.name, 60, 178.6, fit(c.name, 13, 160)) };
}

// ---- the court: a page who carries, a knight who rides, a queen and a king enthroned ----
const KING = { wands: 'red', cups: 'blue', swords: 'white', pentacles: 'uraeus' }, QUEEN = { wands: 'sun', cups: 'horns', swords: 'feather', pentacles: 'plumes' }, HORSE = { wands: '#b9673a', cups: WHITE, swords: '#d9c9a0', pentacles: '#5c4632' };
const ground = (fill = '#d9b56e') => `<rect x="11" y="152" width="98" height="14" fill="${fill}"/><path d="M11 152H109" stroke-width="1"/>`;
// What a courtier carries sits in the forward hand: the staff stands on the ground, the rest are held up.
const held = (suit, pip, pose) => { const y = pose === 'stand' ? 28 : 52; return suit === 'wands' ? (pose === 'ride' ? PARTS.was(25, y + 22, 66) : PARTS.was(25, 100, pose === 'stand' ? 90 : 76)) : at(25, y - (suit === 'cups' ? 12 : suit === 'swords' ? 15 : 10), pose === 'stand' ? .8 : .74, pip); };
const COURT = {
  11: (suit, pip) => ground() + g(circ(0, 0, 7, CARNELIAN) + circ(0, 0, 4.6, GOLD), 27, 46) + g(PARTS.papyrus(), 25, 152, 1.15) + g(PARTS.papyrus(), 35, 152, .85) + g(PARTS.papyrus(), 17, 152, .7) + g(person({ hair: 'sidelock', armF: 'fwd', armB: 'down', sash: SUIT_COLOR[suit], items: held(suit, pip, 'stand') }), 60, 152, 1.08),
  12: (suit, pip) => ground() + g(PARTS.pyramids(), 40, 152, .9) + g(PARTS.horse(HORSE[suit], SUIT_COLOR[suit]), 58, 152, 1.2) + g(person({ pose: 'ride', hair: 'cloth', armF: 'fwd', armB: 'rein', sash: SUIT_COLOR[suit], items: held(suit, pip, 'ride') }), 55, 138.5, .8),
  13: (suit, pip) => PARTS.cornice() + ground() + g(PARTS.throne(SUIT_COLOR[suit]), 50, 148, 1.1) + g(person({ sex: 'f', pose: 'sit', crown: QUEEN[suit], armF: 'fwd', armB: 'lap', sash: SUIT_COLOR[suit], items: held(suit, pip, 'sit') }), 50, 148, 1.1) + ln('M96 152v-10', 1.1, MALACHITE) + g(PARTS.lotus(), 96, 142, 1.05),
  14: (suit, pip) => PARTS.cornice() + ground() + g(PARTS.throne(SUIT_COLOR[suit]), 50, 148, 1.1) + g(person({ pose: 'sit', hair: suit === 'pentacles' ? 'nemes' : 'bald', crown: KING[suit], beard: true, armF: 'fwd', armB: 'chest', sash: SUIT_COLOR[suit], items: held(suit, pip, 'sit') + PARTS.crook(-3, 53) }), 50, 148, 1.1),
};

// What a card's picture shows, in a line: for the card sheets, and for readers who cannot see it.
const THING = { wands: ['was sceptre', 'was sceptres'], cups: ['lotus cup', 'lotus cups'], swords: ['sickle sword', 'sickle swords'], pentacles: ['star disc', 'star discs'] }, COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export function showsOf(card) {
  if (card.arcana === 'major') return SHOWS[card.id] || '';
  const [one, many] = THING[card.suit] || ['sign', 'signs'], n = card.number;
  if (n === 1) return `A single ${one} under the winged sun, with a lotus opening beneath it.`;
  if (n <= 10) return `${COUNT[n]} ${many}${card.suit === 'wands' || card.suit === 'swords' ? ' standing in rows' : ''}.`;
  return { 11: `A page with the sidelock of youth carries a ${one} past a stand of papyrus.`, 12: `A rider carries a ${one} past the pyramids.`, 13: `A queen sits enthroned holding a ${one}, a lotus growing beside her.`, 14: `A king sits enthroned holding a ${one} and the crook of kingship.` }[n] || '';
}

// ---- the back: a lotus rosette on a field of stars, the same either way up ----
let uid = 0;
export function cardBack() {
  const half = `<path d="M60 100C52 84 52 66 60 50C68 66 68 84 60 100Z" fill="${LAPIS}"/><path d="M60 100C47 90 40 75 41 60C52 68 58 82 60 100ZM60 100C73 90 80 75 79 60C68 68 62 82 60 100Z" fill="${FAIENCE}"/><path d="M60 100C42 96 31 85 27 72C41 75 53 85 60 100ZM60 100C78 96 89 85 93 72C79 75 67 85 60 100Z" fill="${MALACHITE}"/><path d="M60 50V100" fill="none" stroke-width=".6"/>${g(PARTS.bud(), 30, 44, 1.3, false, 180)}${g(PARTS.bud(), 90, 44, 1.3, true, 180)}<g stroke="none">${[[22, 24], [44, 20], [76, 20], [98, 24], [34, 34], [60, 30], [86, 34], [20, 58], [100, 58], [18, 84], [102, 84]].map(([x, y]) => star(x, y, 3.1, GOLD)).join('')}</g>`;
  return `<svg class="tface" viewBox="0 0 120 200" aria-hidden="true"><rect width="120" height="200" rx="4" fill="${PAPER}"/>${BORDER}<rect x="11" y="11" width="98" height="178" fill="${NIGHT}" stroke="${INK}" stroke-width="1"/><g stroke="${INK}" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round">${half}<g transform="rotate(180 60 100)">${half}</g><circle cx="60" cy="100" r="9" fill="${GOLD}"/><circle cx="60" cy="100" r="5" fill="${CARNELIAN}"/></g><rect x=".7" y=".7" width="118.600" height="198.600" rx="3.500" fill="none" stroke="${INK}" stroke-width="1.4"/></svg>`;
}

export function cardSVG(card) {
  const id = `ef${++uid}`, p = card.arcana === 'major' ? trump(card, id) : minor(card, id);
  return `<svg class="tface" viewBox="0 0 120 200" role="img" aria-label="${card.name}"><rect width="120" height="200" rx="4" fill="${PAPER}"/>${BORDER}<clipPath id="${id}"><rect x="11" y="28" width="98" height="138"/></clipPath><rect x="11" y="28" width="98" height="138" fill="${SAND}"/><g clip-path="url(#${id})" stroke="${INK}" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round">${p.art}</g><rect x="11" y="28" width="98" height="138" fill="none" stroke="${INK}" stroke-width="1.1"/>${p.top}${p.foot}<rect x=".7" y=".7" width="118.600" height="198.600" rx="3.500" fill="none" stroke="${INK}" stroke-width="1.4"/></svg>`;
}
