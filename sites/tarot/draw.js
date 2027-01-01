// draw.js — the Draw page. Choose a spread, shuffle, and turn the cards one at a
// time. The reading itself comes from the Workbench's engine (core/tarot.js); this
// file only lays it on the table.
import { tarotReading, SPREADS, SPREAD_KEYS } from '../../assets/js/core/tarot.js';
import { DECK_IDS } from '../../assets/js/core/data/tarot-deck.js';
import { openDeck, showProof } from '../../assets/js/app/pick-deck.js';
import { TAROT_DECK } from '../../assets/js/core/data/tarot-deck.js';
import { cardSVG, showsOf } from './face.js';
import { $, $$, esc, icon, copyText, download } from '../_kit/kit.js';
import { mount, cardBack, shuffledDraw, encodeDraws, decodeDraws } from './site.js';
import { canMix, watchHand, shuffleDeck } from './chance.js';
import { lineFor } from './lines.js';

mount('index.html');
watchHand();   // the reader's own movements are one of the things the shuffle is mixed from (chance.js)

// How each spread sits on the table, in card widths (a card is 1 wide and 5/3 tall).
// `label` puts the place's name over the card; the Celtic Cross is too close for that and uses numbers.
const TALL = 5 / 3, STEP = TALL + 0.1, CROSS = (3 * STEP + TALL - (3 * TALL + 0.2)) / 2;
const LAYOUT = {
  single: { W: 1, H: TALL, cmax: '200px', label: true, at: [[0, 0]] },
  three: { W: 3.28, H: TALL, cmax: '176px', label: true, at: [[0, 0], [1.14, 0], [2.28, 0]] },
  horseshoe: { W: 5.4, H: TALL + 0.9, cmax: '132px', label: true, at: [[0, 0.9], [1.1, 0.32], [2.2, 0], [3.3, 0.32], [4.4, 0.9]] },
  celticCross: { W: 5.29, H: 3 * STEP + TALL, cmax: '112px', tall: true, at: [
    [1.42, CROSS + TALL + 0.1], [1.42, CROSS + TALL + 0.1], [1.42, CROSS + 2 * (TALL + 0.1)], [0, CROSS + TALL + 0.1], [1.42, CROSS], [2.84, CROSS + TALL + 0.1],
    [4.29, 3 * STEP], [4.29, 2 * STEP], [4.29, STEP], [4.29, 0]] },
};
const FRIENDLY = {
  single: ['One card', 'For today, or a simple question.'],
  three: ['Three cards', 'Past, present and future.'],
  horseshoe: ['Horseshoe', 'Five cards: what’s hidden and what’s in the way.'],
  celticCross: ['Celtic Cross', 'Ten cards for the whole picture.'],
};
const RELATION = { reinforce: 'They double each other', strengthen: 'They help each other', weaken: 'They pull against each other', neutral: 'They leave each other alone' };

let spreadKey = 'three', reading = null, draws = null, turned = new Set(), selected = -1;

// ---- 1. the four spreads as tiles
// The little picture of a spread is drawn in card widths and fitted to whatever box the page gives it,
// so it stays readable in a wide tile on a desk and in a small square on a phone.
function thumb(key) {
  const L = LAYOUT[key];
  return `<svg viewBox="-0.06 -0.06 ${(L.W + 0.12).toFixed(2)} ${(L.H + 0.12).toFixed(2)}" aria-hidden="true">${L.at.map(([x, y], i) => {
    const cross = key === 'celticCross' && i === 1;
    return `<rect x="${x}" y="${y.toFixed(3)}" width="1" height="${TALL.toFixed(3)}" rx=".05"${cross ? ` transform="rotate(90 ${(x + 0.5).toFixed(3)} ${(y + TALL / 2).toFixed(3)})"` : ''}/>`;
  }).join('')}</svg>`;
}
$('#spreads').insertAdjacentHTML('beforeend', SPREAD_KEYS.map(k => `<label class="spread"><input type="radio" name="spread" value="${k}"${k === spreadKey ? ' checked' : ''}>${thumb(k)}<div><b>${FRIENDLY[k][0]}</b><span>${FRIENDLY[k][1]}</span></div></label>`).join(''));

// ---- 2. the table
function setBoard(key) {
  const L = LAYOUT[key], board = $('#board'), cloth = board.parentElement;
  board.style.cssText = `--W:${L.W};--H:${L.H};--cmax:${L.cmax};--hmax:var(${L.tall ? '--hmax-tall' : '--hmax-flat'})`;   // the two heights are in tarot.css, which sets them by screen
  cloth.style.cssText = `--bw:calc(${L.cmax} * ${L.W});--lab:${L.label ? '1.9rem' : '10px'}`;
  // The stage needs the table's width too: beside the reading, the table's column cannot size itself from its cards.
  $('#stage').style.setProperty('--bw', `calc(${L.cmax} * ${L.W})`);
  $('#stage').classList.toggle('is-tall', !!L.tall);
  return L;
}
function slotHTML(key, i, inner) {
  const L = LAYOUT[key], pos = SPREADS[key].positions[i], [x, y] = L.at[i];
  return `<div class="slot${pos.rotated ? ' is-cross' : ''}" style="--x:${x};--y:${y}">${L.label ? `<span class="where">${esc(pos.label)}</span>` : `<span class="no" aria-hidden="true">${pos.n}</span>`}${inner}</div>`;
}
function showEmpty() {
  setBoard(spreadKey);
  $('#board').innerHTML = SPREADS[spreadKey].positions.map((_, i) => slotHTML(spreadKey, i, '<span class="placeholder"></span>')).join('');
  $('#table-hint').textContent = `${FRIENDLY[spreadKey][0]}: ${SPREADS[spreadKey].description}`;
  $('#spread-line').textContent = FRIENDLY[spreadKey][1];
  $('#turn-all').hidden = true; $('#whole').hidden = true;
  $('#focus').innerHTML = '<p class="focus-empty">Turn a card and its reading appears here.</p>';
}
const labelFor = (c, up) => up ? `${c.position}: ${c.card.name}${c.reversed ? ', upside down' : ''}. Show its reading.` : `Card ${c.n}, ${c.position}: face down. Turn it.`;
function lay(newDraws, { reveal = false } = {}) {
  const question = $('#question').value.trim();
  try { reading = tarotReading(spreadKey, newDraws, { question }); }
  catch (e) { $('#focus').innerHTML = `<p class="focus-empty">The cards couldn’t be laid (${esc(e.message)}). Try drawing again.</p>`; return; }
  draws = newDraws; turned = new Set(); selected = -1;
  setBoard(spreadKey);
  $('#board').innerHTML = reading.cards.map((c, i) => slotHTML(spreadKey, i,
    `<button type="button" class="tc" data-i="${i}" style="--i:${i}" aria-label="${esc(labelFor(c, false))}"><span class="tc-in"><span class="tc-f tc-back">${cardBack()}</span><span class="tc-f tc-front${c.reversed ? ' is-rev' : ''}">${cardSVG(c.card)}</span></span></button>`)).join('');
  $('#table-hint').textContent = reading.cards.length > 1 ? 'Tap a card to turn it. Start with number one.' : 'Tap the card to turn it.';
  $('#turn-all').hidden = reading.cards.length < 2; $('#whole').hidden = true;
  $('#spread-line').textContent = FRIENDLY[spreadKey][1];
  $('#focus').innerHTML = `${stepsHTML()}<p class="focus-empty">Turn a card and its reading appears here.</p>`;
  history.replaceState(null, '', `${location.pathname}?${new URLSearchParams({ ts: spreadKey, td: encodeDraws(draws), ...(question ? { tq: question } : {}) })}`);
  if (reveal) turnAll(true);
}
function cardHTML(c) {
  // The line for this card in this place (lines.js), then, kept small beneath it, what the picture shows (for the
  // Major Arcana, whose old descriptions are of other pictures) or the tradition's own words.
  const say = lineFor(c.card, c.reversed, reading.spread?.key || spreadKey, c.n);
  return `<article class="reading-card"><div class="face${c.reversed ? ' is-rev' : ''}">${cardSVG(c.card)}</div><div>
    <p class="kicker where">${reading.cards.length > 1 ? `${c.n}. ` : ''}${esc(c.position)}</p>
    <h3>${esc(c.card.name)}${c.reversed ? ' <span class="tag red">upside down</span>' : ''}</h3>
    ${say ? `<p class="says">${esc(say.line)}</p><p class="place">${esc(say.place)}</p><p class="asks-you"><b>What it asks of you.</b> ${esc(say.asks)}</p>` : `<p class="asks">${esc(c.positionMeaning)}</p>`}
    <p class="words">${(c.text || []).map(w => `<span class="tag">${esc(w)}</span>`).join('')}</p>
    <p class="muted small">${c.reversed ? 'Upside down, a card’s force is blocked, turned inward or delayed. ' : ''}${c.card.arcana === 'major' ? `In the picture: ${esc(showsOf(c.card))}` : c.reversed ? `Upright, the tradition describes it like this: ${esc(c.card.meaning)}` : `In the tradition’s own words: ${esc(c.meaning)}`}</p></div></article>`;
}
// The two steps over the reading: back one card, and on to the next, which turns it when it is still face down.
// They let a spread be read through with one thumb, without going back up to the table for each card.
function nextCard() { for (let i = 0; i < reading.cards.length; i++) if (!turned.has(i)) return i; return (selected + 1) % reading.cards.length; }
function stepsHTML() {
  const n = reading.cards.length; if (n < 2) return '';
  const left = n - turned.size;
  return `<div class="focus-nav"><button type="button" class="btn ghost sm" data-step="-1"${selected <= 0 ? ' disabled' : ''} aria-label="The card before">${icon('left')}</button>
    <span>${selected >= 0 ? `${selected + 1} of ${n}` : `${n} cards, face down`}</span>
    <button type="button" class="btn sm" data-step="1">${left ? `Turn card ${nextCard() + 1}` : 'Next card'}${icon('right')}</button></div>`;
}
function select(i) {
  selected = i;
  $$('.tc').forEach(b => b.classList.toggle('is-sel', +b.dataset.i === i));
  $('#focus').innerHTML = stepsHTML() + cardHTML(reading.cards[i]);
}
function turn(i, quiet = false) {
  const btn = $(`.tc[data-i="${i}"]`), c = reading.cards[i];
  if (!turned.has(i)) { turned.add(i); btn.classList.add('is-up'); btn.setAttribute('aria-label', labelFor(c, true)); }
  if (!quiet) select(i);
  if (turned.size === reading.cards.length) finish();
}
function turnAll(instant = false) {
  reading.cards.forEach((_, i) => { if (!turned.has(i)) setTimeout(() => turn(i, true), instant ? 0 : i * 130); });
  setTimeout(() => select(selected < 0 ? 0 : selected), instant ? 0 : reading.cards.length * 130);
}
function finish() {
  const r = reading;
  $('#turn-all').hidden = true;
  $('#table-hint').textContent = r.cards.length > 1 ? 'All turned. Tap any card to read it again.' : 'Turned.';
  $('#whole-question').textContent = r.question ? `You asked: ${r.question}` : '';
  $('#glance').innerHTML = r.summaryLines.map(s => `<li>${esc(s)}</li>`).join('');
  $('#reading-list').innerHTML = r.cards.length > 1 ? r.cards.map(cardHTML).join('') : '';
  $('#pairs').innerHTML = r.dignities.map(d => `<div class="pair"><b>${esc(d.between[0])} and ${esc(d.between[1])}</b><span>${RELATION[d.relation] || esc(d.relation)}: ${esc(d.note)}</span></div>`).join('');
  $('#pairs-fold').hidden = !r.dignities.length;
  $('#workbench').href = `https://astrology.occultkranti.com/pages/tarot.html${location.search}`;
  $('#whole').hidden = false;
}
function asText() {
  const r = reading;
  return [`Tarot: ${FRIENDLY[spreadKey][0]}`, r.question ? `Question: ${r.question}` : '', '',
    ...r.cards.map(c => { const say = lineFor(c.card, c.reversed, r.spread?.key || spreadKey, c.n); return `${c.n}. ${c.position}: ${c.card.name}${c.reversed ? ' (upside down)' : ''}\n${say ? `   ${say.line}\n   ${say.place}\n   What it asks of you: ${say.asks}\n` : ''}   Keywords: ${(c.text || []).join(', ')}.`; }), '',
    ...(r.summaryLines.length ? ['At a glance', ...r.summaryLines.map(s => `- ${s}`), ''] : []),
    'A story to think with, not a prediction.', `Drawn ${new Date().toLocaleString()} at ${location.origin}${location.pathname}`, location.href].filter(l => l !== '').join('\n') + '\n';
}

// ---- the shuffle: chance gathered from the device, the reader's hand, a quantum generator and public beacons (chance.js)
const utc = time => `${new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(time))} UTC`;
const DRAND_CHAIN = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971';
// What each source is, in plain words. A link is built here from a round number, never taken from an answer.
const SOURCE = {
  device: () => ['Your device', 'Its own generator, which the system feeds from hardware noise, and the small wobble in its own timing.'],
  hand: s => ['Your hand', `${s.moves.toLocaleString('en')} movements, taps and keys since this page opened, each timed to a fraction of a millisecond.`],
  quantum: (s, all) => s.bytes ? ['A quantum generator', `${s.bytes} bytes decided by single photons, fetched for this shuffle alone from the ${s.from || 'laboratory'}.${all.direct ? ' These bits placed every card.' : ''}`] : ['A quantum generator', 'It could not be reached for this shuffle, so the other sources carried it.'],
  drand: s => [`drand, round ${s.round.toLocaleString('en')}`, 'A public value from the League of Entropy, a new one every three seconds.', `https://api.drand.sh/${DRAND_CHAIN}/public/${s.round}`],
  nist: s => [`NIST beacon, pulse ${s.round.toLocaleString('en')}`, `Published${s.time ? ` at ${utc(s.time)}` : ''} by the United States’ standards laboratory.`, s.chain ? `https://beacon.nist.gov/beacon/2.0/chain/${s.chain}/pulse/${s.round}` : ''],
  curby: s => [`CURBy, pulse ${s.round.toLocaleString('en')}`, `The University of Colorado’s public beacon${s.time ? `, at ${utc(s.time)}` : ''}.`],
  server: () => ['This site’s server', '64 bytes from its own generator.'],
};
function showChance(result) {
  const sources = result ? result.sources : [{ id: 'device' }];
  $('#chance-list').innerHTML = sources.filter(s => SOURCE[s.id]).map(s => { const [name, line, link] = SOURCE[s.id](s, result || {}); return `<li><b>${esc(name)}</b><span>${esc(line)}${link ? ` <a href="${esc(link)}" rel="noopener">See it</a>` : ''}</span></li>`; }).join('');
  $('#chance-note').textContent = result
    ? 'All of it is hashed together, so the shuffle is at least as unpredictable as the best of these, even if another failed. A fair shuffle doesn’t make a reading true. It only means that nobody, and nothing, chose your cards.'
    : 'This browser could only use its own generator for this shuffle. It is still a fair one.';
  $('#chance').hidden = false; $('#chance').open = false;
}
// The outside sources are asked for at this site's own address. A copy of these pages kept elsewhere has no such address, and shuffles with the device and the hand.
const OPTIONS = { endpoint: location.pathname.includes('/sites/') ? null : 'entropy' };
let shuffling = false, picker = null, lastWay = 'draw';
async function shuffleAndLay() {
  if (shuffling) return;
  if (picker) { picker.close(); }
  lastWay = 'draw'; showProof($('#proof'), null);
  shuffling = true; $('#pick-own').disabled = true;
  const button = $('#draw'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  button.disabled = true; button.textContent = 'Shuffling…';
  showEmpty(); $('#chance').hidden = true;
  $$('#board .placeholder').forEach((p, i) => { p.classList.add('is-shuffling'); p.style.setProperty('--i', i); });
  $('#table-hint').textContent = 'Shuffling. Chance is being gathered from your device, your hand, a quantum generator and three public beacons.';
  $('#focus').innerHTML = '<p class="focus-empty">The deck is being shuffled.</p>';
  $('#table').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  const least = new Promise(done => setTimeout(done, calm ? 0 : 700));   // long enough to see the deck move
  let result = null;
  try { if (canMix()) result = await shuffleDeck(DECK_IDS, OPTIONS); } catch { result = null; }
  await least;
  const count = SPREADS[spreadKey].count, upsideDown = $('#reversals').checked;
  const draws = result ? result.order.slice(0, count).map(c => ({ id: c.id, reversed: upsideDown && c.reversed })) : shuffledDraw(count, upsideDown);
  button.disabled = false; button.textContent = 'Shuffle and draw'; shuffling = false; $('#pick-own').disabled = false;
  lay(draws); showChance(result);
}

// ---- or the reader picks: the whole deck face up, turned over, shuffled as often as they like, and picked from (pick-deck.js)
const WORDS = { one: 'card', many: 'cards', all: 'the whole deck' };
const BACK = `center / 100% 100% no-repeat url("data:image/svg+xml,${encodeURIComponent(cardBack().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")`;
const placesOf = key => SPREADS[key].positions.map(p => p.label);
function pickOwn() {
  if (shuffling || picker) { if (picker) $('#table').scrollIntoView({ block: 'start' }); return; }
  const before = { reading, whole: $('#whole').hidden, turnAll: $('#turn-all').hidden, hint: $('#table-hint').textContent };
  lastWay = 'pick'; $('#stage').hidden = true; $('#whole').hidden = true; $('#turn-all').hidden = true; $('#chance').hidden = true; showProof($('#proof'), null);
  $('#table-hint').textContent = '';
  picker = openDeck($('#pick'), {
    items: TAROT_DECK.map(c => ({ id: c.id, name: c.name, face: () => cardSVG(c) })),
    need: SPREADS[spreadKey].count, places: placesOf(spreadKey), back: BACK, words: WORDS, options: OPTIONS,
    upsideDown: () => $('#reversals').checked,
    onShuffle: result => showChance(result.plain ? null : result),
    onLay: (picked, proof) => {
      picker = null; $('#stage').hidden = false;
      lay(picked); showChance(proof.result.plain ? null : proof.result); showProof($('#proof'), proof, { words: WORDS });
      $('#table').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      const first = $('#board .tc'); if (first) first.focus({ preventScroll: true });
    },
    onClose: () => { picker = null; $('#stage').hidden = false; if (reading && reading === before.reading) { $('#whole').hidden = before.whole; $('#turn-all').hidden = before.turnAll; $('#table-hint').textContent = before.hint; } else showEmpty(); $('#chance').hidden = true; if (!shuffling) $('#pick-own').focus({ preventScroll: true }); },
  });
  $('#table').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

// ---- wiring
$('#spreads').addEventListener('change', e => { if (e.target.name === 'spread') { spreadKey = e.target.value; if (shuffling) return; reading = null;
  if (picker) { showEmpty(); $('#table-hint').textContent = ''; picker.set({ need: SPREADS[spreadKey].count, places: placesOf(spreadKey) }); history.replaceState(null, '', location.pathname); return; }   // the deck on the table stays as it is, and only the number to pick changes
  showEmpty(); $('#chance').hidden = true; showProof($('#proof'), null); history.replaceState(null, '', location.pathname); } });
$('#draw-form').addEventListener('submit', e => { e.preventDefault(); shuffleAndLay(); });
$('#pick-own').addEventListener('click', pickOwn);
$('#reversals').addEventListener('change', () => { if (picker && picker.state === 'down') picker.say('That counts from the next shuffle. Shuffle again to use it.'); });
$('#board').addEventListener('click', e => { const b = e.target.closest('.tc'); if (b && reading) turn(+b.dataset.i); });
$('#focus').addEventListener('click', e => {
  const b = e.target.closest('[data-step]'); if (!b || !reading) return;
  const way = b.dataset.step;
  if (way === '1') turn(nextCard()); else if (selected > 0) turn(selected - 1);
  const again = $(`#focus [data-step="${way}"]:not([disabled])`) || $('#focus [data-step="1"]'); if (again) again.focus({ preventScroll: true });   // the buttons were redrawn: keep the place for a keyboard
});
$('#turn-all').addEventListener('click', () => turnAll());
$('#again').addEventListener('click', () => { if (lastWay === 'pick') pickOwn(); else $('#draw').click(); });
// A phone has its own share sheet, so there the button opens it. Anywhere else, and if the sheet fails, the link is copied.
const canShare = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
if (canShare) $('#copy').textContent = 'Share this spread';
$('#copy').addEventListener('click', async () => {
  if (canShare) { try { await navigator.share({ title: document.title, url: location.href }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copyText(location.href, 'Link copied. It opens this same spread.');
});
$('#save').addEventListener('click', () => download(asText(), 'tarot-reading.txt'));

// A link with a spread in it opens that spread, already turned.
(function restore() {
  const q = new URLSearchParams(location.search), key = q.get('ts'), list = decodeDraws(q.get('td'));
  if (key && SPREADS[key] && list.length === SPREADS[key].count) {
    spreadKey = key; const radio = $(`input[name="spread"][value="${key}"]`); if (radio) radio.checked = true;
    $('#question').value = (q.get('tq') || '').slice(0, 200);
    lay(list, { reveal: true });
    if (reading) return;
  }
  showEmpty();
})();
