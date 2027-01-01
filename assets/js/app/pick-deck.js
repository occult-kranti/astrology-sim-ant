// pick-deck.js — the whole deck on the table, for a reader who would sooner pick than be dealt to.
//
// Every card is shown face up first, so it can be seen that they are all there. They are turned over and
// shuffled in front of the reader: each card on the screen really does travel to the place the shuffle
// (chance.js) gave it. They can be shuffled again as often as the reader likes, looked at, and then picked
// from, one for each place. Before any card is picked the order is sealed, and after the cards are laid the
// seal can be opened and checked (see sealOrder in chance.js).
//
// It knows nothing of tarot or runes: a page hands it the items, their backs and the words for them.
import { shuffleFairly, sealOrder, fingerprint, canMix } from './chance.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(done => setTimeout(done, ms));
const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/**
 * Opens the deck in `host`.
 *   items       [{ id, name, face }]: face is a function that returns the face's HTML
 *   need        how many to pick; `places` names them, when they have names
 *   back        CSS for the back, as a `background` value
 *   ratio       a card's shape, as `aspect-ratio`; columns: [phone, middle, wide]
 *   words       { one, many, all }: 'card', 'cards', 'the whole deck'
 *   upsideDown  () => whether cards may come out upside down
 *   options     what the shuffle is given (chance.js gather): the address of the outside sources, or null
 *   onShuffle(result), onLay(picked, proof), onClose()
 * Returns { set({ need, places }), close(), say(text) }.
 */
export function openDeck(host, { items, need, places = [], back, ratio = '3 / 5', columns = [10, 13, 20], words, upsideDown = () => false, options = { endpoint: null }, onShuffle = () => {}, onLay, onClose = () => {} }) {
  const byId = new Map(items.map(it => [it.id, it])), total = items.length;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || !cards[0].animate; } catch { return true; } };
  let order = items.map(it => ({ id: it.id, reversed: false }));   // what lies in each place, first place first
  let state = 'open', shuffles = 0, picks = [], seal = null, result = null, alive = true;

  host.hidden = false;
  host.innerHTML = `<div class="pk" style="--c1:${columns[0]};--c2:${columns[1]};--c3:${columns[2]};--ratio:${esc(ratio)}">
    <p class="pk-say" role="status"></p>
    <div class="pk-bar">
      <button type="button" class="btn" data-do="lay" hidden>Lay my ${esc(words.many)}</button>
      <button type="button" class="btn" data-do="shuffle">Shuffle them</button>
      <button type="button" class="btn ghost" data-do="look" hidden>Show the faces</button>
      <button type="button" class="btn ghost" data-do="close">Close</button>
    </div>
    <div class="pk-deck" role="group" aria-label="${esc(words.all)}"></div>
    <details class="fold pk-seal" hidden><summary>Don’t trust the shuffle?</summary>
      <p>The order is already fixed, before you pick. This seal was worked out from it:</p>
      <p><code class="pk-code"></code></p>
      <p>Note it down if you like. Once your ${esc(words.many)} are laid, the whole order is opened for you, and the seal can be worked out again from it. If even one had been moved after you saw the seal, it would come out different.</p>
      <p>You can also have them shuffled again as often as you like, or look at the faces first. After a look they have to be shuffled again before you pick.</p></details></div>`;
  const $ = sel => host.querySelector(sel), deck = $('.pk-deck'), button = name => $(`[data-do="${name}"]`);
  deck.style.setProperty('--back', back);
  deck.innerHTML = items.map((_, i) => `<button type="button" class="pk-c" tabindex="${i ? -1 : 0}" style="--i:${i}"><span class="pk-f"></span><span class="pk-b"></span></button>`).join('');
  let cards = [...deck.children];   // in the order they lie on the table, so cards[i] holds order[i]

  const say = text => { $('.pk-say').textContent = text; };
  const place = i => (places.length > 1 && places[i] ? places[i] : '');
  function told() {
    if (state === 'open') return `This is ${words.all}: ${total} ${words.many}, all face up. Shuffle them, and they are turned over and mixed in front of you.`;
    if (state === 'busy') return `Shuffling. Every ${words.one} is on its way to a new place.`;
    if (state === 'look') return `This is the order they’re in now. Shuffle again before you pick, so that the order is a secret once more.`;
    if (!picks.length) return `Shuffled ${times(shuffles)}. Shuffle again as often as you like, or pick ${need === 1 ? `one ${words.one}` : `${need} ${words.many}`}${place(0) ? `, starting with ${place(0)}` : ''}.`;
    if (picks.length < need) return `${picks.length} of ${need} picked. ${place(picks.length) ? `Now pick one for ${place(picks.length)}.` : `Pick ${need - picks.length} more.`}`;
    return need === 1 ? `That’s your ${words.one}. Lay it, or tap it again to put it back.` : `Your ${need} ${words.many} are picked. Lay them, or tap one again to put it back.`;
  }
  function refresh() {
    deck.dataset.state = state;
    cards.forEach((el, i) => {
      const at = picks.indexOf(i), it = byId.get(order[i].id), up = state === 'open' || state === 'look';
      el.classList.toggle('is-picked', at >= 0);
      if (at >= 0) el.dataset.n = at + 1; else delete el.dataset.n;
      if (state === 'down') el.setAttribute('aria-pressed', String(at >= 0)); else el.removeAttribute('aria-pressed');
      el.setAttribute('aria-disabled', String(state !== 'down'));
      el.setAttribute('aria-label', up ? `${i + 1} of ${total}: ${it.name}${order[i].reversed ? ', upside down' : ''}` : `${i + 1} of ${total}, face down${at >= 0 ? `, picked${place(at) ? ` for ${place(at)}` : ` as number ${at + 1}`}` : ''}`);
    });
    const busy = state === 'busy';
    button('lay').hidden = state !== 'down' && !busy; button('lay').disabled = busy || picks.length < need;   // all four are there during the shuffle, so that nothing jumps when it ends
    button('shuffle').disabled = busy; button('shuffle').textContent = shuffles ? 'Shuffle again' : 'Shuffle them';
    button('shuffle').classList.toggle('ghost', state === 'down');
    button('look').hidden = state !== 'down' && !busy; button('look').disabled = busy; button('close').disabled = false;
    $('.pk-seal').hidden = state !== 'down' || !seal; if (seal) $('.pk-code').textContent = seal.code;
    say(told());
  }
  const showFaces = () => cards.forEach((el, i) => { const f = el.firstElementChild; f.innerHTML = byId.get(order[i].id).face(); f.classList.toggle('is-rev', order[i].reversed); });
  const hideFaces = () => cards.forEach(el => { const f = el.firstElementChild; f.innerHTML = ''; f.classList.remove('is-rev'); });   // face down, a card's page holds nothing of what it is

  // ---- the shuffle, seen: the cards are swept about the table until the order is known, and then each goes to its place
  async function sweep(pending) {
    const w = deck.clientWidth, h = deck.clientHeight, cw = cards[0].offsetWidth, ch = cards[0].offsetHeight;
    const home = cards.map(el => ({ x: el.offsetLeft, y: el.offsetTop })), now = cards.map(() => 'translate(0px, 0px) rotate(0deg)'), running = [];
    const move = (i, to, duration, delay, easing) => { running.push(cards[i].animate([{ transform: now[i] }, { transform: to }], { duration, delay, easing, fill: 'both' })); now[i] = to; };
    let done = null; pending.then(r => { done = r; });
    // Math.random only decides how the sweep looks. Where each card ends up is the shuffle's doing.
    for (let round = 0; alive && (round < 3 || !done) && round < 14; round++) {
      cards.forEach((el, i) => { el.style.zIndex = 1 + Math.floor(Math.random() * total); move(i, `translate(${(Math.random() * (w - cw) - home[i].x).toFixed(1)}px, ${(Math.random() * (h - ch) - home[i].y).toFixed(1)}px) rotate(${(Math.random() * 50 - 25).toFixed(1)}deg)`, 430, Math.random() * 60, 'cubic-bezier(.45, .05, .4, 1)'); });
      await sleep(470);
    }
    const found = await pending;
    if (!alive) return found;
    const from = new Map(order.map((c, i) => [c.id, i]));   // where each card lay before, so where its element is
    const next = found.order.map(c => cards[from.get(c.id)]);
    found.order.forEach((c, k) => { const i = from.get(c.id); move(i, `translate(${home[k].x - home[i].x}px, ${home[k].y - home[i].y}px) rotate(0deg)`, 520, k * 4, 'cubic-bezier(.2, .7, .2, 1)'); });
    await sleep(520 + total * 4 + 30);
    deck.append(...next); running.forEach(a => a.cancel()); next.forEach(el => { el.style.zIndex = ''; });
    cards = next;
    return found;
  }
  async function shuffle() {
    if (state === 'busy') return;
    const wasUp = state !== 'down', held = host.contains(document.activeElement);
    state = 'busy'; picks = []; seal = null; refresh();
    const still = calm();
    if (wasUp) { deck.classList.add('is-down'); if (!still) await sleep(620); hideFaces(); }
    const pending = shuffleFairly(order.map(c => c.id), options);
    const found = still ? await pending : await sweep(pending);
    if (!alive) return;
    const flips = !!upsideDown();
    order = found.order.map(c => ({ id: c.id, reversed: flips && c.reversed })); result = found; shuffles++;
    try { seal = canMix() ? await sealOrder(order) : null; } catch { seal = null; }
    if (!alive) return;
    cards.forEach((el, i) => { el.tabIndex = i ? -1 : 0; el.style.setProperty('--i', i); });
    state = 'down'; refresh();
    if (held && !host.contains(document.activeElement)) button('shuffle').focus({ preventScroll: true });   // a button that is switched off lets go of the keyboard
    onShuffle(found);
  }
  function look() {
    if (state !== 'down') return;
    state = 'look'; picks = []; seal = null; showFaces(); deck.classList.remove('is-down'); refresh(); button('shuffle').focus({ preventScroll: true });
  }
  function pick(i) {
    if (state !== 'down') { if (state !== 'busy') say(state === 'open' ? `Shuffle them first, and then pick.` : told()); return; }
    const at = picks.indexOf(i);
    if (at >= 0) picks.splice(at, 1);
    else if (picks.length < need) picks.push(i);
    else if (need === 1) picks = [i];
    else { say(`You have your ${need} already. Tap one of them again to put it back first.`); return; }
    refresh();
  }
  function lay() {
    if (state !== 'down' || picks.length < need) return;
    const proof = { order, picks: picks.slice(), seal, shuffles, result, names: order.map(c => byId.get(c.id).name) };
    const chosen = picks.map(i => ({ ...order[i] }));
    close(true); onLay(chosen, proof);
  }
  function close(quiet = false) { if (!alive) return; alive = false; host.hidden = true; host.innerHTML = ''; if (!quiet) onClose(); }

  host.firstElementChild.addEventListener('click', e => {
    const act = e.target.closest('[data-do]'), card = e.target.closest('.pk-c');
    if (act) ({ lay, shuffle, look, close: () => close() })[act.dataset.do]();
    else if (card) { const i = cards.indexOf(card); cards.forEach((el, k) => { el.tabIndex = k === i ? 0 : -1; }); pick(i); }
  });
  // The deck is one stop for the Tab key. The arrows walk it.
  deck.addEventListener('keydown', e => {
    const i = cards.indexOf(e.target.closest('.pk-c')); if (i < 0) return;
    const across = Math.max(1, cards.findIndex(el => el.offsetTop > cards[0].offsetTop));
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + across, ArrowUp: i - across, Home: 0, End: total - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); if (to < 0 || to >= total) return;
    cards[i].tabIndex = -1; cards[to].tabIndex = 0; cards[to].focus();
  });

  showFaces(); refresh(); button('shuffle').focus({ preventScroll: true });
  return {
    set(change) { need = change.need ?? need; places = change.places ?? places; picks = picks.slice(0, need); refresh(); },
    say, close,
    get state() { return state; },
  };
}

/** After the cards are laid: the whole order, opened, and the seal to check it by. */
export function showProof(host, proof, { words = { one: 'card' } } = {}) {
  if (!proof || !proof.seal) { host.hidden = true; host.innerHTML = ''; return; }
  const mine = new Map(proof.picks.map((i, k) => [i, k + 1]));
  host.hidden = false;
  host.innerHTML = `<details class="fold pk-proof"><summary>Check this shuffle yourself</summary>
    <p>The order was fixed before you picked, and this is the seal you were shown then:</p>
    <p><code class="pk-code">${esc(proof.seal.code)}</code></p>
    <p>Here is the order, from the first ${esc(words.one)} to the last. Yours are marked.</p>
    <ol class="pk-order">${proof.order.map((c, i) => `<li${mine.has(i) ? ' class="is-mine"' : ''}>${esc(proof.names[i])}${c.reversed ? ', upside down' : ''}${mine.has(i) ? ` <b>your ${proof.picks.length > 1 ? `no. ${mine.get(i)}` : words.one}</b>` : ''}</li>`).join('')}</ol>
    <p>The seal is the SHA-256 of this text: a random number, then that same order. Any SHA-256 tool gives the same answer.</p>
    <p><textarea class="pk-text" readonly rows="4" aria-label="The text the seal was made from">${esc(proof.seal.text)}</textarea></p>
    <div class="pk-bar"><button type="button" class="btn ghost" data-check>Work out the seal again</button></div>
    <p class="pk-answer" role="status"></p></details>`;
  host.querySelector('[data-check]').addEventListener('click', async () => {
    const code = await fingerprint(host.querySelector('.pk-text').value), same = code === proof.seal.code;
    host.querySelector('.pk-answer').textContent = same ? `It comes out the same: ${code.slice(0, 12)}… Nothing was moved after you saw the seal.` : `It comes out different: ${code}. The text isn’t the one that was sealed.`;
  });
}
