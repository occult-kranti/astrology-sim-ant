// site.js — what every Tarot page shares: the frame, the card back, the shuffle.
import { mountSite } from '../_kit/kit.js';
import { DECK_IDS } from '../../assets/js/core/data/tarot-deck.js';

export const NAV = [
  { href: 'index.html', label: 'Draw', icon: 'cards', line: 'Lay a spread and turn the cards' },
  { href: 'today.html', label: 'Today', icon: 'sun', line: 'One card for the day' },
  { href: 'cards.html', label: 'Cards', icon: 'grid', line: 'All 78 cards and what they mean' },
  { href: 'guide.html', label: 'Guide', icon: 'book', line: 'How a reading works' },
];
export const NOTE = 'The cards are shuffled on your device and nothing you type leaves it. Tarot is an old art of reflection: the meanings here are the tradition’s, kept as history. It has never been shown to predict anything, so don’t use it for medical, legal or money decisions.';
export const mount = current => mountSite({ id: 'tarot', name: 'Tarot', nav: NAV, current, note: NOTE });

// The back of every card: the Workbench's compass star on ruled paper, in the same ink as the faces.
const INK = '#24170e', PAPER = '#f3e7cd', RED = '#98291b';
let n = 0;
export function cardBack() {
  const id = `tb${++n}`;
  return `<svg class="tface" viewBox="0 0 120 200" aria-hidden="true"><defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" stroke="${INK}" stroke-width=".7" opacity=".55"/></pattern></defs>
    <rect width="120" height="200" rx="4" fill="${PAPER}"/><rect x="9" y="9" width="102" height="182" fill="url(#${id})"/><rect x="9" y="9" width="102" height="182" fill="none" stroke="${RED}" stroke-width="1.6"/>
    <circle cx="60" cy="100" r="33" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/><circle cx="60" cy="100" r="28.5" fill="none" stroke="${INK}" stroke-width=".7"/>
    <path d="M60 74l5.4 20.600L86 100l-20.600 5.400L60 126l-5.400-20.600L34 100l20.600-5.400z" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/><path d="M60 74v52l-5.400-20.600L34 100h52l-20.600-5.400z" fill="${INK}"/>
    <rect x=".7" y=".7" width="118.600" height="198.600" rx="3.500" fill="none" stroke="${INK}" stroke-width="1.4"/><rect x="4" y="4" width="112" height="192" fill="none" stroke="${INK}" stroke-width=".7"/></svg>`;
}

// The shuffle lives in the page, never in the engine: the browser's own strong random numbers.
export function randInt(max) {
  try {
    const a = new Uint32Array(1), limit = Math.floor(0x100000000 / max) * max;
    do crypto.getRandomValues(a); while (a[0] >= limit);   // no modulo bias
    return a[0] % max;
  } catch { return Math.floor(Math.random() * max); }
}
export function shuffledDraw(count, reversals) {
  const ids = DECK_IDS.slice();
  for (let i = ids.length - 1; i > 0; i--) { const j = randInt(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, count).map(id => ({ id, reversed: !!reversals && randInt(2) === 1 }));
}
// A link carries a spread the same way the Workbench's tarot page does, so either site opens the other's links.
export const encodeDraws = draws => draws.map(d => d.id + (d.reversed ? '.r' : '')).join(',');
export function decodeDraws(text) {
  return String(text || '').split(',').filter(Boolean).map(tok => { const reversed = tok.endsWith('.r'); return { id: reversed ? tok.slice(0, -2) : tok, reversed }; });
}
export const ELEMENT_WORD = { Fire: 'Fire', Water: 'Water', Air: 'Air', Earth: 'Earth' };
