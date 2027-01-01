// Checks what the pick-your-own table rests on (assets/js/app/chance.js): that the plain shuffle is fair, that the full
// one is used when it can be, and that the seal tells on any change to the order. The table itself is tried in a browser.
// Run from the repository root: node scripts/tests/pick-deck.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { plainShuffle, shuffleFairly, sealOrder, fingerprint } from '../../assets/js/app/chance.js';
import * as fromSite from '../../sites/tarot/chance.js';
import { DECK_IDS } from '../../assets/js/core/data/tarot-deck.js';
import { RUNES } from '../../assets/js/core/runes.js';

let n = 0;
const ok = (cond, what) => { assert.ok(cond, what); n++; };
const same = (a, b, what) => { assert.deepEqual(a, b, what); n++; };
const chi = (counts, total) => { const e = total / counts.length; return counts.reduce((s, c) => s + (c - e) ** 2 / e, 0); };

ok(fromSite.shuffleDeck && fromSite.sealOrder === sealOrder, 'the Tarot site shuffles with the same code');
for (const [name, ids] of [['tarot', DECK_IDS], ['runes', RUNES.map(r => r.id)]]) {
  const plain = plainShuffle(ids), full = await shuffleFairly(ids, { endpoint: null });
  for (const order of [plain, full.order]) same(order.map(c => c.id).sort(), ids.slice().sort(), `${name}: every one is still there, once`);
  ok(!full.plain && full.bits > 0, `${name}: the full shuffle is used where the browser can do it`);
}
{ // where each of 24 lands over many plain shuffles
  const ids = Array.from({ length: 24 }, (_, i) => String(i)), runs = 24000, first = new Array(24).fill(0), last = new Array(24).fill(0); let flipped = 0;
  for (let i = 0; i < runs; i++) { const o = plainShuffle(ids); first[+o[0].id]++; last[+o[23].id]++; flipped += o[0].reversed; }
  ok(chi(first, runs) < 65 && chi(last, runs) < 65, `no lot favours an end of the table (chi-square ${chi(first, runs).toFixed(1)}, ${chi(last, runs).toFixed(1)})`);
  ok(Math.abs(flipped / runs - .5) < .02, 'half come out upside down');
}
{ // shuffling again starts from the order on the table and still gives a fresh one
  const a = await shuffleFairly(DECK_IDS, { endpoint: null }), b = await shuffleFairly(a.order.map(c => c.id), { endpoint: null });
  ok(a.order.filter((c, i) => c.id === b.order[i].id).length < 15, 'a second shuffle leaves hardly any card where it was');
}
{ // the seal
  const order = plainShuffle(DECK_IDS), seal = await sealOrder(order), again = await sealOrder(order);
  same(seal.code, createHash('sha256').update(seal.text).digest('hex'), 'the seal is the plain SHA-256 of its text, so any tool can check it');
  same(await fingerprint(seal.text), seal.code, 'and the page works out the same');
  ok(seal.code !== again.code, 'the same order gets a different seal each time, so a seal tells nothing of the order');
  same(seal.text.split('|')[1], order.map(c => c.id + (c.reversed ? '.r' : '')).join(','), 'the text holds the whole order, upside down or not');
  const moved = order.slice(); [moved[3], moved[40]] = [moved[40], moved[3]];
  const altered = `${seal.text.split('|')[0]}|${moved.map(c => c.id + (c.reversed ? '.r' : '')).join(',')}`;
  ok(await fingerprint(altered) !== seal.code, 'two cards changing places breaks the seal');
}
console.log(`pick-deck: ${n} checks passed`);
