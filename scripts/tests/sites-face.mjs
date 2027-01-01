// Checks the Tarot site's own deck (sites/tarot/face.js): that every one of the 78 cards and the back draws as
// well-formed SVG, that no card leaks into another, and that each picture has its line of description.
// Run from the repository root: node scripts/tests/sites-face.mjs
import assert from 'node:assert/strict';
import { cardSVG, cardBack, showsOf, SUIT_COLOR } from '../../sites/tarot/face.js';
import { TRUMPS, SHOWS } from '../../sites/tarot/face-trumps.js';
import { TAROT_DECK } from '../../assets/js/core/data/tarot-deck.js';

let n = 0;
const ok = (cond, what) => { assert.ok(cond, what); n++; };
const same = (a, b, what) => { assert.deepEqual(a, b, what); n++; };

// Well-formed enough for a browser and for XML: every tag that opens also closes, in order.
function balanced(svg) {
  const stack = [];
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:"[^"]*"|[^">])*?)(\/?)>/g)) {
    if (m[4]) continue;
    if (m[1]) { if (stack.pop() !== m[2]) return false; } else stack.push(m[2]);
  }
  return stack.length === 0;
}

const majors = TAROT_DECK.filter(c => c.arcana === 'major');
same(Object.keys(TRUMPS).sort(), majors.map(c => c.id).sort(), 'there is a picture for each of the 22 Major Arcana');
same(Object.keys(SHOWS).sort(), majors.map(c => c.id).sort(), 'and a line saying what each shows');
same(Object.keys(SUIT_COLOR).sort(), ['cups', 'pentacles', 'swords', 'wands'], 'the four suits have their colours');

let total = 0; const ids = new Set(), faces = new Set();
for (const card of TAROT_DECK) {
  const svg = cardSVG(card); total += svg.length;
  ok(svg.startsWith('<svg class="tface" viewBox="0 0 120 200" role="img"') && svg.endsWith('</svg>'), `${card.id} is one card-shaped drawing`);
  ok(svg.includes(`aria-label="${card.name}"`), `${card.id} is named for screen readers`);
  ok(balanced(svg), `${card.id}: every tag closes`);
  ok(!/NaN|undefined|Infinity|null|\[object/.test(svg), `${card.id}: no broken numbers or blanks`);
  ok(svg.length > 2500 && svg.length < 40000, `${card.id} is a real picture of a sensible size (${svg.length})`);
  const clip = svg.match(/<clipPath id="([^"]+)"/)[1];
  ok(!ids.has(clip) && svg.includes(`url(#${clip})`), `${card.id} has a clip of its own`); ids.add(clip);
  const face = svg.replaceAll(clip, ''); ok(!faces.has(face), `${card.id} looks like no other card`); faces.add(face);
  const shows = showsOf(card);
  ok(/^[A-Z].{12,}\.$/.test(shows) && !/undefined/.test(shows), `${card.id}: its picture is described`);
}
ok(cardSVG(TAROT_DECK[0]) !== cardSVG(TAROT_DECK[0]), 'two drawings of one card get different ids, so they can share a page');
ok(total < 900000, `the whole deck is light enough to show at once (${Math.round(total / 1024)} KB)`);

const back = cardBack();
ok(back.startsWith('<svg class="tface" viewBox="0 0 120 200" aria-hidden="true"') && balanced(back), 'the back is one well-formed drawing, hidden from screen readers');
ok(back.includes('rotate(180 60 100)') && !/id=/.test(back), 'the back is the same either way up, so it cannot give a reversed card away');
ok(!back.includes('<text'), 'the back carries no words');
console.log(`sites-face: ${n} checks passed, the deck is ${Math.round(total / 1024)} KB`);
