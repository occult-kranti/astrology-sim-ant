// Checks the Tarot site's reading lines (sites/tarot/lines.js): that every card has its words both ways up,
// that every place in every spread has a frame, and that the sentences they build read as sentences.
// Run from the repository root: node scripts/tests/sites-lines.mjs
import assert from 'node:assert/strict';
import { SAYS, ROLES, SPREAD_PLACES, lineFor, sayOf, sayName } from '../../sites/tarot/lines.js';
import { TAROT_DECK, cardById } from '../../assets/js/core/data/tarot-deck.js';
import { SPREADS } from '../../assets/js/core/tarot.js';

let n = 0;
const ok = (cond, what) => { assert.ok(cond, what); n++; };
const same = (a, b, what) => { assert.deepEqual(a, b, what); n++; };

// ---- every card, both ways up
same(Object.keys(SAYS).sort(), TAROT_DECK.map(c => c.id).sort(), 'there are words for exactly the 78 cards');
const seen = new Set();
for (const card of TAROT_DECK) {
  const s = SAYS[card.id];
  ok(Array.isArray(s) && s.length === 4 && s.every(t => typeof t === 'string' && t.trim() === t && t.length > 12), `${card.id} has four pieces of text`);
  for (const i of [0, 2]) {
    ok(/^[a-z]/.test(s[i]) && !/[.!?]$/.test(s[i]), `${card.id}: what it stands for fits inside a sentence`);
    ok(s[i].split(', ').length >= 3 && /, or /.test(s[i]), `${card.id}: it names three things, the last after "or"`);
    ok(!seen.has(s[i]), `${card.id}: its words are its own`); seen.add(s[i]);
  }
  for (const i of [1, 3]) ok(/^[A-Z]/.test(s[i]) && /[.?]$/.test(s[i]) && s[i].length < 110, `${card.id}: what it asks is one short sentence`);
  ok(!s.some(t => /  |undefined|—|\s[,.]/.test(t)), `${card.id}: no stray spaces, dashes or blanks`);
}

// ---- every place in every spread
for (const [key, spread] of Object.entries(SPREADS)) {
  same((SPREAD_PLACES[key] || []).length, spread.count, `${key} has a frame for each of its ${spread.count} places`);
  for (const [role] of SPREAD_PLACES[key]) ok(ROLES[role] && ROLES[role].length === 2, `${key}: the role "${role}" is known`);
}
ok(Object.keys(ROLES).every(r => Object.values(SPREAD_PLACES).some(ps => ps.some(p => p[0] === r))), 'no frame is left unused');

// ---- the sentences
const page = cardById('cups-page');
same(lineFor(page, false, 'celticCross', 3).line, 'The Page of Cups in the foundation position means your current situation grew out of a quiet emotional awakening, an intuitive nudge, or a fresh burst of creative imagination.', 'the foundation line reads as written');
ok(lineFor(page, true, 'three', 1).line.startsWith('The Page of Cups, upside down, in the past position means what led you here was '), 'upside down is said in the line');
ok(lineFor(page, false, 'single', 1).line.startsWith('The Page of Cups on its own means the heart of the matter is '), 'a single card has no place to name');
same([sayName(cardById('the-fool')), sayName(cardById('strength')), sayName(cardById('wheel-of-fortune')), sayName(cardById('swords-ten'))], ['The Fool', 'Strength', 'The Wheel of Fortune', 'The Ten of Swords'], 'names begin a sentence properly');
same(lineFor(page, false, 'three', 4), null, 'a place the spread does not have gives nothing');
same(lineFor({ id: 'nope', name: 'Nope' }, false, 'three', 1), null, 'an unknown card gives nothing');
same(sayOf(page, true).asks, SAYS['cups-page'][3], 'upside down has its own counsel');
let lines = 0;
for (const card of TAROT_DECK) for (const reversed of [false, true]) for (const [key, spread] of Object.entries(SPREADS)) for (let i = 1; i <= spread.count; i++) {
  const l = lineFor(card, reversed, key, i); lines++;
  assert.ok(l && /^[A-Z].*[a-z]\.$/.test(l.line) && !/  |undefined| ,|\.\./.test(l.line) && l.line.length < 330 && /\.$/.test(l.place) && l.asks, `${card.id} ${reversed ? 'upside down ' : ''}in ${key} ${i}: ${l && l.line}`);
}
n++;
console.log(`sites-lines: ${n} checks passed over ${lines} lines`);
