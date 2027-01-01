// site.js — what every Tarot page shares: the frame, the card back, the shuffle.
import { mountSite } from '../_kit/kit.js';
import { DECK_IDS, cardById } from '../../assets/js/core/data/tarot-deck.js';
import { cardSVG, cardBack, showsOf } from './face.js';

export const NAV = [
  { href: 'index.html', label: 'Draw', icon: 'cards', line: 'Lay a spread and turn the cards' },
  { href: 'today.html', label: 'Today', icon: 'sun', line: 'One card for the day' },
  { href: 'cards.html', label: 'Cards', icon: 'grid', line: 'All 78 cards and what they mean' },
  { href: 'guide.html', label: 'Guide', icon: 'book', line: 'How a reading works' },
];
export const NOTE = 'The cards are shuffled on your device and nothing you type leaves it. Tarot is an old art of reflection: the meanings here are the tradition’s, kept as history. It has never been shown to predict anything, so don’t use it for medical, legal or money decisions.';
export function mount(current) {
  const frame = mountSite({ id: 'tarot', name: 'Tarot', nav: NAV, current, note: NOTE });
  // The picture beside a page's title is one of the deck's own cards, named in the page's HTML.
  for (const el of document.querySelectorAll('[data-card]')) { const c = cardById(el.dataset.card); if (!c) continue; el.innerHTML = cardSVG(c).replace('role="img"', 'aria-hidden="true"'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', `${c.name}: ${showsOf(c)}`); }
  return frame;
}

// The deck itself, faces and back, is drawn in face.js.
export { cardBack };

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
