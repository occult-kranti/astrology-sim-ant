// chance.js — where a shuffle's chance comes from, and how it is mixed. The Tarot site and the Workbench's tarot
// and rune pages all shuffle with this.
//
// A program can only imitate chance: its "random" numbers are worked out from a seed. A tarot deck has 78! orders,
// about 2^382, so a generator that starts from a 256-bit seed can never reach most of them. This gathers chance from
// the world instead, from places that know nothing of each other, and lets it place the cards:
//
//   the device    its own generator, which the operating system feeds from hardware noise, and the small wobble in
//                 how long its own work takes
//   the hand      every movement, tap and key since the page opened: where, and when to a fraction of a millisecond
//                 (never which key)
//   a quantum     fresh bytes decided by single photons in a laboratory's generator, fetched for this one shuffle
//   generator
//   the beacons   values that laboratories and a league of servers publish on the minute, signed and dated, which
//                 nobody could have known a moment earlier
//   the server    bytes from the generator of the server that sent this page
//
// All of it is hashed together with SHA-512, so the result is at least as unpredictable as the best of the parts, even
// if every other part failed or lied. When quantum bytes arrive they are laid over the hash's output bit for bit, so
// the measured bits themselves place the cards and any of the 78! orders can come up.
//
// The page asks its own server for the outside parts (see the site's /entropy). Nothing about the reader is sent.
// Sources and reading: the Fisher–Yates shuffle (Durstenfeld 1964, Knuth's Algorithm P); RFC 4086 section 5 on mixing
// sources; NIST SP 800-90B for the health check; Kavuri et al., Nature 642 (2025) on beacons of certified randomness.

const enc = new TextEncoder();
const u32 = n => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]);
const join = chunks => { const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0)); let at = 0; for (const c of chunks) { out.set(c, at); at += c.length; } return out; };
const HEX = /^[0-9a-f]*$/i;
const unhex = text => Uint8Array.from(String(text).match(/../g) || [], pair => parseInt(pair, 16));
const sha512 = async bytes => new Uint8Array(await crypto.subtle.digest('SHA-512', bytes));

/** Whether this browser can mix at all: it needs the Web Crypto hash, which only a secure page has. */
export const canMix = () => typeof crypto !== 'undefined' && !!crypto.subtle && typeof crypto.getRandomValues === 'function';

// ---- the hand: a ring of the last 512 things the reader did, by place and time ----------------
const RING = 512, ring = new Float64Array(RING * 3);
let moves = 0, watching = false;
function note(a, b) { const i = (moves++ % RING) * 3; ring[i] = performance.now(); ring[i + 1] = a; ring[i + 2] = b; }
/** Starts noting the reader's movements. Cheap, and nothing noted ever leaves the page: it only feeds the hash. */
export function watchHand() {
  if (watching || typeof window === 'undefined' || !window.addEventListener) return;
  watching = true;
  const quiet = { passive: true, capture: true };
  window.addEventListener('pointermove', e => note(e.clientX, e.clientY), quiet);
  window.addEventListener('pointerdown', e => note(e.clientX, e.clientY), quiet);
  window.addEventListener('touchmove', e => { const t = e.touches && e.touches[0]; if (t) note(t.clientX, t.clientY); }, quiet);
  window.addEventListener('keydown', () => note(-1, -1), quiet);   // when a key went down, never which
  window.addEventListener('scroll', () => note(window.scrollX, window.scrollY), quiet);
}
export const handMoves = () => moves;

// ---- the device's own wobble: how long the same small piece of work takes, over and over ------
function wobble(rounds = 128) {
  const out = new Float64Array(rounds);
  let x = 1;
  for (let i = 0; i < rounds; i++) {
    const t = performance.now();
    for (let j = 0; j < 300 + (x & 63); j++) x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    out[i] = performance.now() - t;
  }
  return new Uint8Array(out.buffer);
}

/**
 * Whether bytes look like noise: about half their bits are ones, and they hold many different values.
 * A generator that has stuck fails this. It is a tripwire, in the spirit of SP 800-90B's health tests, not a proof.
 */
export function healthy(bytes) {
  if (!bytes || bytes.length < 64) return false;
  let ones = 0;
  const seen = new Set();
  for (const byte of bytes) { seen.add(byte); for (let b = byte; b; b &= b - 1) ones++; }
  const bits = bytes.length * 8;
  return Math.abs(ones - bits / 2) < 5 * Math.sqrt(bits) / 2 && seen.size >= Math.min(200, bytes.length / 4);
}

// ---- what the server passes on ---------------------------------------------------------------
const BEACONS = new Set(['drand', 'nist', 'curby']);
const whole = n => (Number.isSafeInteger(n) && n > 0 ? n : null);
/** Reads the server's answer, keeping only what has the right shape. Anything else is left out, never trusted. */
export function readAnswer(answer) {
  const out = { edge: null, quantum: null, quantumFrom: '', beacons: [] };
  if (!answer || typeof answer !== 'object') return out;
  if (typeof answer.edge === 'string' && answer.edge.length === 128 && HEX.test(answer.edge)) out.edge = unhex(answer.edge);
  const q = answer.quantum && answer.quantum.hex;
  if (typeof q === 'string' && q.length >= 128 && q.length <= 2048 && q.length % 2 === 0 && HEX.test(q)) {
    const bytes = unhex(q);
    if (healthy(bytes)) { out.quantum = bytes; out.quantumFrom = String(answer.quantum.from || '').slice(0, 40); }
  }
  for (const b of Array.isArray(answer.beacons) ? answer.beacons.slice(0, 6) : []) {
    if (!b || !BEACONS.has(b.id) || out.beacons.some(x => x.id === b.id)) continue;
    const round = whole(b.round), value = typeof b.value === 'string' && b.value.length >= 32 && b.value.length <= 256 && b.value.length % 2 === 0 && HEX.test(b.value) ? unhex(b.value) : null;
    if (!round || !value) continue;
    const time = typeof b.time === 'string' && !Number.isNaN(Date.parse(b.time)) ? new Date(b.time).toISOString() : '';
    out.beacons.push({ id: b.id, round, chain: whole(b.chain) || 0, value, time });
  }
  return out;
}
async function fromServer(endpoint, wait, fetcher) {
  try {
    const response = await fetcher(endpoint, { cache: 'no-store', credentials: 'omit', signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(wait) : undefined });
    if (!response.ok) return readAnswer(null);
    return readAnswer(await response.json());
  } catch { return readAnswer(null); }   // offline, or this copy of the site has no such address: the shuffle goes on without
}

/**
 * Gathers every part. Returns { parts, sources, quantum }: the labelled bytes to hash, what to tell the reader,
 * and the quantum bytes to lay over the hash's output (or null).
 */
export async function gather({ endpoint = 'entropy', wait = 3000, fetcher = typeof fetch === 'function' ? fetch.bind(globalThis) : null } = {}) {
  const local = crypto.getRandomValues(new Uint8Array(64)), timing = wobble();
  const when = new Float64Array([Date.now(), performance.now()]);
  const parts = [['device', local], ['wobble', timing], ['moment', new Uint8Array(when.buffer)]];
  const sources = [{ id: 'device' }];
  if (moves) { parts.push(['hand', new Uint8Array(ring.buffer.slice(0))], ['moves', u32(moves)]); sources.push({ id: 'hand', moves }); }
  const far = endpoint && fetcher ? await fromServer(endpoint, wait, fetcher) : readAnswer(null);
  if (far.quantum) { parts.push(['quantum', far.quantum]); sources.push({ id: 'quantum', bytes: far.quantum.length, from: far.quantumFrom }); }
  else if (endpoint && fetcher) sources.push({ id: 'quantum', bytes: 0 });
  for (const b of far.beacons) { parts.push([`beacon:${b.id}:${b.round}`, b.value]); sources.push({ id: b.id, round: b.round, chain: b.chain, time: b.time }); }
  if (far.edge) { parts.push(['server', far.edge]); sources.push({ id: 'server' }); }
  return { parts, sources, quantum: far.quantum };
}

/** Hashes the labelled parts into one 64-byte seed. Each part is framed by its name and length, so no two sets of parts can read the same. */
export async function mix(parts) {
  return sha512(join([enc.encode('occultkranti tarot shuffle 1'), ...parts.flatMap(([name, bytes]) => { const label = enc.encode(name); return [u32(label.length), label, u32(bytes.length), bytes]; })]));
}
/** `size` bytes drawn out of a seed (SHA-512 over a counter), with the quantum bytes laid over the front of them. */
export async function stream(seed, size, quantum) {
  const blocks = [];
  for (let i = 0; i * 64 < size; i++) blocks.push(await sha512(join([seed, u32(i), enc.encode('stream')])));
  const out = join(blocks).slice(0, size);
  if (quantum) for (let i = 0; i < quantum.length && i < size; i++) out[i] ^= quantum[i];
  return out;
}

// ---- from bits to a shuffled deck ------------------------------------------------------------
/** Hands out a byte string one bit at a time, and counts what it gave. */
export function bitsOf(bytes) {
  let at = 0;
  return {
    take(k) { if (at + k > bytes.length * 8) throw new RangeError('out of bits'); let v = 0; for (let i = 0; i < k; i++, at++) v = (v << 1) | ((bytes[at >> 3] >> (7 - (at & 7))) & 1); return v; },
    get used() { return at; },
  };
}
/** A whole number from 0 to n-1, each equally likely: take just enough bits, and take again when they overshoot. No remainder is ever folded back, so nothing leans. */
export function below(bits, n) {
  if (n <= 1) return 0;
  const k = 32 - Math.clz32(n - 1);
  for (;;) { const v = bits.take(k); if (v < n) return v; }
}
/** The Fisher–Yates shuffle of the whole deck, then one bit for each card: upright or upside down. */
export function shuffleWith(ids, bits) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) { const j = below(bits, i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck.map(id => ({ id, reversed: bits.take(1) === 1 }));
}

/**
 * Shuffles a deck with everything above. Returns { order: [{ id, reversed }], sources, bits, direct }:
 * `bits` is how many bits the shuffle used, and `direct` says the quantum bytes covered all of them.
 */
export async function shuffleDeck(ids, options) {
  const found = await gather(options), seed = await mix(found.parts);
  for (let size = 512; ; size *= 2) {
    const bits = bitsOf(await stream(seed, size, found.quantum));
    try {
      const order = shuffleWith(ids, bits);
      return { order, sources: found.sources, bits: bits.used, direct: !!found.quantum && bits.used <= found.quantum.length * 8 };
    } catch (e) { if (!(e instanceof RangeError) || size >= 8192) throw e; }   // out of bits (it needs about 690 of 4,096): draw a longer stream
  }
}

/** Where the Workbench's pages ask for the outside sources: its own address has them. Copies elsewhere (GitHub, a download) have none, and shuffle with the device and the hand. */
export const workbenchSources = () => ({ endpoint: typeof location !== 'undefined' && location.hostname === 'astrology.occultkranti.com' ? '/entropy' : null });
/** One line on what a shuffle was mixed from. */
export function sourcesLine({ sources = [], direct } = {}) {
  const names = { device: 'your device', hand: 'the movements of your hand', quantum: 'a quantum generator', drand: 'the drand beacon', nist: 'the NIST beacon', curby: 'the University of Colorado’s beacon', server: 'this site’s server' };
  const had = sources.filter(s => names[s.id] && !(s.id === 'quantum' && !s.bytes)).map(s => names[s.id]);
  return `Shuffled with chance from ${had.length > 1 ? `${had.slice(0, -1).join(', ')} and ${had[had.length - 1]}` : had[0] || names.device}.${direct ? ' The quantum bits set the order.' : ''}`;
}

/** A fair shuffle from the browser's own generator alone: no remainder is folded back, so nothing leans. */
export function plainShuffle(ids) {
  const one = n => {
    try { const a = new Uint32Array(1), limit = Math.floor(0x100000000 / n) * n; do crypto.getRandomValues(a); while (a[0] >= limit); return a[0] % n; }
    catch { return Math.floor(Math.random() * n); }
  };
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) { const j = one(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck.map(id => ({ id, reversed: one(2) === 1 }));
}
/** The full shuffle where the browser can do it, and the plain one where it can't (`plain` says so). It never fails. */
export async function shuffleFairly(ids, options) {
  try { if (canMix()) return await shuffleDeck(ids, options); } catch { /* fall through to the plain shuffle */ }
  return { order: plainShuffle(ids), sources: [{ id: 'device' }], bits: 0, direct: false, plain: true };
}

// ---- the seal: a shuffle's order, fixed before anybody picks from it ---------------------------
const hexOf = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
/** The SHA-256 of a text, as 64 hex digits. */
export const fingerprint = async text => hexOf(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
/**
 * Seals an order: { text, code }. The text is the whole order behind a random number, and the code is its SHA-256.
 * The code is shown before the reader picks and the text after, so a card moved in between would show.
 * The random number keeps the code from telling anything about the order until then.
 */
export async function sealOrder(order) {
  const text = `${hexOf(crypto.getRandomValues(new Uint8Array(16)))}|${order.map(c => c.id + (c.reversed ? '.r' : '')).join(',')}`;
  return { text, code: await fingerprint(text) };
}
