// Checks the Tarot site's shuffle (sites/tarot/chance.js): that it is a true shuffle, that it leans nowhere,
// that every part it is mixed from changes it, and that a bad answer from outside is left out, never trusted.
// Run from the repository root: node scripts/tests/sites-chance.mjs
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { canMix, healthy, readAnswer, gather, mix, stream, bitsOf, below, shuffleWith, shuffleDeck } from '../../sites/tarot/chance.js';
import { DECK_IDS } from '../../assets/js/core/data/tarot-deck.js';

let n = 0;
const ok = (cond, what) => { assert.ok(cond, what); n++; };
const same = (a, b, what) => { assert.deepEqual(a, b, what); n++; };
const hex = bytes => Buffer.from(bytes).toString('hex');
// Chi-square against "every outcome equally likely". The limits are loose: a fair source passes them all but a few times in a million runs.
const chi = (counts, total) => { const e = total / counts.length; return counts.reduce((s, c) => s + (c - e) ** 2 / e, 0); };

ok(canMix(), 'Node has the Web Crypto hash this needs');
same(DECK_IDS.length, 78, 'the deck has 78 cards');

// ---- bits, and a whole number from them
{
  const bits = bitsOf(Uint8Array.from([0b10110010, 0b01000001]));
  same([bits.take(1), bits.take(3), bits.take(4), bits.take(8)], [1, 0b011, 0b0010, 0b01000001], 'bits come out in order, high bit first');
  same(bits.used, 16, 'it counts what it gave'); assert.throws(() => bits.take(1), RangeError); n++;
  for (const size of [2, 3, 5, 10, 77, 78]) {
    const counts = new Array(size).fill(0), draws = 40000, src = bitsOf(randomBytes(draws * 4));
    for (let i = 0; i < draws; i++) counts[below(src, size)]++;
    ok(counts.every(c => c > 0) && chi(counts, draws) < size + 6 * Math.sqrt(2 * size) + 12, `a number below ${size} leans nowhere (chi-square ${chi(counts, draws).toFixed(1)})`);
  }
  same(below(bitsOf(new Uint8Array(1)), 1), 0, 'below 1 is always 0, and costs no bits');
}

// ---- the shuffle itself
{
  const order = shuffleWith(DECK_IDS, bitsOf(randomBytes(512)));
  same(order.length, 78, 'all 78 come out'); same(new Set(order.map(c => c.id)).size, 78, 'each once'); same([...order.map(c => c.id)].sort(), [...DECK_IDS].sort(), 'and they are the deck');
  ok(order.every(c => typeof c.reversed === 'boolean'), 'each card is upright or upside down');
  // with all-zero bits the shuffle is fixed and known: every card swaps with the first place in turn
  const zero = shuffleWith(['a', 'b', 'c', 'd'], bitsOf(new Uint8Array(8)));
  same(zero.map(c => c.id).join(''), 'bcda', 'Fisher–Yates, from the top down'); ok(zero.every(c => !c.reversed));
  // every card is equally likely in every place, and each is upside down half the time
  const small = ['a', 'b', 'c', 'd', 'e', 'f'], runs = 30000, place = small.map(() => new Array(small.length).fill(0)); let flips = 0;
  const perms = new Map();
  for (let r = 0; r < runs; r++) { const out = shuffleWith(small, bitsOf(randomBytes(16))); out.forEach((c, i) => { place[small.indexOf(c.id)][i]++; if (c.reversed) flips++; }); const key = out.map(c => c.id).join(''); perms.set(key, (perms.get(key) || 0) + 1); }
  ok(place.every(row => chi(row, runs) < 30), 'each card turns up in each place equally often');
  same(perms.size, 720, 'all 720 orders of six cards come up'); ok(chi([...perms.values()], runs) < 720 + 6 * Math.sqrt(1440), 'and equally often');
  ok(Math.abs(flips / (runs * small.length) - 0.5) < 0.01, 'half the cards come out upside down');
  // how many bits a full shuffle needs: more than the 383 that 78! orders demand, and well under the 1,024 the quantum bytes carry
  let most = 0, sum = 0; for (let r = 0; r < 2000; r++) { const b = bitsOf(randomBytes(512)); shuffleWith(DECK_IDS, b); most = Math.max(most, b.used); sum += b.used; }
  ok(sum / 2000 > 460 && most < 1024, `a full shuffle uses about ${Math.round(sum / 2000)} bits, at most ${most} in 2,000 runs`);
}

// ---- mixing: every part counts, and the framing keeps parts apart
{
  const a = [['device', randomBytes(64)], ['hand', randomBytes(32)], ['quantum', randomBytes(128)]];
  const seed = await mix(a);
  same(seed.length, 64, 'the seed is 512 bits'); same(hex(await mix(a)), hex(seed), 'the same parts give the same seed');
  for (let i = 0; i < a.length; i++) { const b = a.map(([k, v]) => [k, Uint8Array.from(v)]); b[i][1][0] ^= 1; ok(hex(await mix(b)) !== hex(seed), `one changed bit in the ${a[i][0]} part changes the seed`); }
  ok(hex(await mix([['ab', Uint8Array.of(1)], ['c', Uint8Array.of(2)]])) !== hex(await mix([['a', Uint8Array.of(1)], ['bc', Uint8Array.of(2)]])), 'names and bytes cannot slide into each other');
  ok(hex(await mix([['a', Uint8Array.of(1, 2)]])) !== hex(await mix([['a', Uint8Array.of(1)], ['', Uint8Array.of(2)]])), 'nor can one part pass for two');
  // the stream: SHA-512 over a counter, with the quantum bytes laid over its front
  const plain = await stream(seed, 200, null), q = randomBytes(128), laid = await stream(seed, 200, q);
  same(plain.length, 200); same(hex(plain.slice(0, 64)), createHash('sha512').update(Buffer.concat([seed, Buffer.from([0, 0, 0, 0]), Buffer.from('stream')])).digest('hex'), 'the first block is the documented hash');
  same(hex(laid.slice(0, 128).map((b, i) => b ^ plain[i])), hex(q), 'the quantum bytes are laid over the front, bit for bit'); same(hex(laid.slice(128)), hex(plain.slice(128)), 'and the rest is untouched');
  ok(healthy(plain) && healthy(laid), 'both look like noise');
}

// ---- what the server says is checked before it is used
{
  const good = { edge: hex(randomBytes(64)), quantum: { hex: hex(randomBytes(128)), from: 'LfD QRNG' }, beacons: [{ id: 'drand', round: 35321113, value: hex(randomBytes(32)) }, { id: 'nist', round: 2088405, chain: 2, value: hex(randomBytes(64)), time: '2027-01-01T01:23:00.000Z' }, { id: 'curby', round: 1673622, value: hex(randomBytes(32)) }] };
  const read = readAnswer(good);
  same([read.edge.length, read.quantum.length, read.quantumFrom, read.beacons.map(b => b.id).join()], [64, 128, 'LfD QRNG', 'drand,nist,curby'], 'a good answer is read whole');
  same(readAnswer({ ...good, quantum: { hex: '00'.repeat(128) } }).quantum, null, 'quantum bytes that are all zero are left out');
  same(readAnswer({ ...good, quantum: { hex: 'zz'.repeat(128) } }).quantum, null, 'and so is anything that is not hex');
  same(readAnswer({ ...good, beacons: [{ id: 'evil', round: 1, value: 'ab'.repeat(32) }, { id: 'drand', round: -4, value: 'ab'.repeat(32) }, { id: 'nist', round: 5, value: 'nope' }, { id: 'curby', round: 7, value: 'ab'.repeat(32), time: 'yesterday' }, { id: 'curby', round: 8, value: 'cd'.repeat(32) }] }).beacons.map(b => [b.id, b.round, b.time]), [['curby', 7, '']], 'unknown beacons, bad rounds, bad values and doubles are dropped');
  for (const junk of [null, 'text', 42, [], { edge: 5, quantum: 'x', beacons: 'y' }]) same(readAnswer(junk), { edge: null, quantum: null, quantumFrom: '', beacons: [] }, 'junk reads as nothing');
  ok(!healthy(new Uint8Array(128)) && !healthy(randomBytes(8)) && healthy(randomBytes(128)), 'the tripwire knows noise from a stuck generator');

  const answering = body => async () => ({ ok: true, json: async () => body });
  const full = await gather({ fetcher: answering(good) });
  same(full.sources.map(s => s.id), ['device', 'quantum', 'drand', 'nist', 'curby', 'server'], 'every source is named for the reader'); same(full.quantum.length, 128);
  ok(full.parts.some(([k]) => k === 'beacon:nist:2088405') && full.parts.some(([k]) => k === 'device') && full.parts.some(([k]) => k === 'wobble'), 'and hashed under its own name');
  for (const fetcher of [async () => { throw new Error('offline'); }, async () => ({ ok: false, json: async () => ({}) }), async () => ({ ok: true, json: async () => { throw new Error('not json'); } })]) {
    const alone = await gather({ fetcher });
    same([alone.sources.map(s => s.id), alone.quantum], [['device', 'quantum'], null], 'when the server cannot answer, the device shuffles alone and the reader is told the quantum source was missing');
  }
  same((await gather({ endpoint: null })).sources.map(s => s.id), ['device'], 'a copy of the pages with no server asks nobody');

  // the whole thing
  const one = await shuffleDeck(DECK_IDS, { fetcher: answering(good) }), two = await shuffleDeck(DECK_IDS, { fetcher: answering(good) });
  same(new Set(one.order.map(c => c.id)).size, 78, 'a full shuffle deals every card once'); ok(one.direct && one.bits < 1024, 'with quantum bytes, they alone cover every bit the shuffle uses');
  ok(one.order.map(c => c.id).join() !== two.order.map(c => c.id).join(), 'the same outside values never give the same deck twice: the device and the moment differ');
  const lone = await shuffleDeck(DECK_IDS, { endpoint: null });
  ok(!lone.direct && new Set(lone.order.map(c => c.id)).size === 78, 'without any outside source it is still a full, fair shuffle');
  // the top card over many shuffles: every card should lead about equally often
  const lead = new Map(DECK_IDS.map(id => [id, 0])), runs = 7800;
  for (let r = 0; r < runs; r++) { const s = await shuffleDeck(DECK_IDS, { endpoint: null }); lead.set(s.order[0].id, lead.get(s.order[0].id) + 1); }
  ok(chi([...lead.values()], runs) < 78 + 6 * Math.sqrt(156), `over ${runs.toLocaleString('en')} shuffles every card leads about equally often (chi-square ${chi([...lead.values()], runs).toFixed(1)} for 77 degrees of freedom)`);
}
console.log(`sites-chance: ${n} checks passed`);
