// cards.js — the whole deck on one page, with a sheet for each card.
import { TAROT_DECK, SUITS, COURT_RANKS } from '../../assets/js/core/data/tarot-deck.js';
import { cardSVG, showsOf } from './face.js';
import { $, $$, esc, icon, onSwipe } from '../_kit/kit.js';
import { mount } from './site.js';
import { sayOf } from './lines.js';

mount('cards.html');

const FILTERS = [['all', 'All 78'], ['major', 'Major Arcana'], ['wands', 'Wands'], ['cups', 'Cups'], ['swords', 'Swords'], ['pentacles', 'Pentacles']];
const groupOf = c => c.arcana === 'major' ? 'major' : c.suit;
const kindOf = c => c.arcana === 'major' ? `Major Arcana · ${c.number}` : `${SUITS[c.suit].name} · ${COURT_RANKS[c.number] || (c.number === 1 ? 'Ace' : c.number)}`;
const hay = c => [c.name, c.element, c.astro, c.hebrew, ...(c.upright || []), ...(c.reversed || [])].filter(Boolean).join(' ').toLowerCase();
let filter = 'all', shown = TAROT_DECK, open = -1;

$('#filters').innerHTML = FILTERS.map(([k, label]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${k === filter}">${label}</button>`).join('');
$('#deck').innerHTML = TAROT_DECK.map((c, i) => `<button type="button" data-i="${i}" data-group="${groupOf(c)}" data-hay="${esc(hay(c))}">${cardSVG(c)}<span>${esc(c.name)}</span></button>`).join('');
$('#card-prev').innerHTML = icon('left'); $('#card-next').innerHTML = icon('right'); $('#card-close').innerHTML = icon('x');
$('#card-prev2').innerHTML = `${icon('left')} Card before`; $('#card-next2').innerHTML = `Next card ${icon('right')}`;   // the same two steps, under the thumb on a phone

function apply() {
  const q = $('#find').value.trim().toLowerCase();
  shown = [];
  $$('#deck button').forEach(b => {
    const ok = (filter === 'all' || b.dataset.group === filter) && (!q || b.dataset.hay.includes(q));
    b.hidden = !ok; if (ok) shown.push(+b.dataset.i);
  });
  $('#deck-count').textContent = shown.length === 78 ? '' : shown.length ? `${shown.length} card${shown.length > 1 ? 's' : ''}` : 'No card matches. Try another word.';
}
function show(i, push = true) {
  const c = TAROT_DECK[i]; open = i;
  $('#card-kind').textContent = kindOf(c);
  $('#card-body').innerHTML = `<div class="face">${cardSVG(c)}</div><div>
    <h2 id="card-name">${esc(c.name)}</h2>
    <p><b>In the picture.</b> ${esc(showsOf(c))}</p>
    <p class="muted">${c.arcana === 'major' ? 'The older cards are described like this' : 'In the tradition’s own words'}: ${esc(c.meaning)}</p>
    ${[['Upright', c.upright, sayOf(c, false)], ['Upside down', c.reversed, sayOf(c, true)]].map(([h, words, say]) => `<h3>${h}</h3><p class="words">${(words || []).map(w => `<span class="tag">${esc(w)}</span>`).join('')}</p>
    ${say ? `<p>It stands for ${esc(say.stands)}.</p><p class="asks-you"><b>What it asks of you.</b> ${esc(say.asks)}</p>` : ''}`).join('')}
    <dl>${c.arcana === 'minor' ? `<dt>Suit</dt><dd>${SUITS[c.suit].name}: ${esc(SUITS[c.suit].of)}</dd>` : ''}
      ${c.element ? `<dt>Element</dt><dd>${esc(c.element)}</dd>` : ''}${c.astro ? `<dt>In the sky</dt><dd>${esc(c.astro)}</dd>` : ''}${c.hebrew ? `<dt>Hebrew letter</dt><dd>${esc(c.hebrew)}</dd>` : ''}</dl>
    <p class="muted small">Meanings follow A. E. Waite (1911) and the Golden Dawn. The picture is this site’s own drawing in the manner of ancient Egyptian painting, not a copy of any deck.</p></div>`;
  const d = $('#card-dialog'); if (!d.open) d.showModal();
  d.scrollTop = 0;
  if (push) history.replaceState(null, '', `#${c.id}`);
}
const step = n => { const list = shown.length ? shown : TAROT_DECK.map((_, i) => i), at = list.indexOf(open); show(list[(at + n + list.length) % list.length]); };

$('#filters').addEventListener('click', e => { const b = e.target.closest('[data-filter]'); if (!b) return; filter = b.dataset.filter; $$('#filters .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
$('#find').addEventListener('input', apply);
$('#deck').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) show(+b.dataset.i); });
$('#card-prev').addEventListener('click', () => step(-1)); $('#card-next').addEventListener('click', () => step(1));
$('#card-prev2').addEventListener('click', () => step(-1)); $('#card-next2').addEventListener('click', () => step(1));
onSwipe($('#card-dialog'), n => step(n));
$('#card-close').addEventListener('click', () => $('#card-dialog').close());
$('#card-dialog').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#card-dialog').addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
$('#card-dialog').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

apply();
const wanted = TAROT_DECK.findIndex(c => c.id === decodeURIComponent(location.hash.slice(1)));
if (wanted >= 0) show(wanted, false);
