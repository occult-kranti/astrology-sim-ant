// today.js — one card for the day. The date picks it, so it is the same for everyone
// and nothing is stored. A small fixed mixing function turns the date into a number.
import { TAROT_DECK } from '../../assets/js/core/data/tarot-deck.js';
import { cardSVG, showsOf } from './face.js';
import { $, esc, todayIn, longDate } from '../_kit/kit.js';
import { mount, cardBack } from './site.js';
import { sayOf, sayName } from './lines.js';

mount('today.html');

/** The card of a civil day: { card, reversed }. One day in four comes out upside down. */
export function cardOfDay({ y, m, d }) {
  let h = (y * 10000 + m * 100 + d) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = (h ^ (h >>> 16)) >>> 0;
  return { card: TAROT_DECK[h % TAROT_DECK.length], reversed: (h >>> 8) % 4 === 0 };
}

const day = todayIn(), { card, reversed } = cardOfDay(day);
$('#day-date').textContent = longDate(day);
$('#day-card').innerHTML = `<button type="button" class="tc" style="--i:0" aria-label="Today’s card, face down. Turn it."><span class="tc-in"><span class="tc-f tc-back">${cardBack()}</span><span class="tc-f tc-front${reversed ? ' is-rev' : ''}">${cardSVG(card)}</span></span></button>`;
$('#day-card').addEventListener('click', () => {
  const btn = $('#day-card .tc');
  btn.classList.add('is-up'); btn.setAttribute('aria-label', `Today’s card: ${card.name}${reversed ? ', upside down' : ''}`);
  const words = reversed ? card.reversed : card.upright, say = sayOf(card, reversed);
  $('#day-text').innerHTML = `<p class="kicker">${card.arcana === 'major' ? 'Major Arcana' : `Suit of ${card.suit[0].toUpperCase()}${card.suit.slice(1)}`}${card.element ? ` · ${esc(card.element)}` : ''}</p>
    <h2>${esc(card.name)}${reversed ? ' <span class="tag red">upside down</span>' : ''}</h2>
    <p class="words">${words.map(w => `<span class="tag">${esc(w)}</span>`).join('')}</p>
    ${say ? `<p class="says">Today ${esc(sayName(card).replace(/^The /, 'the '))}${reversed ? ', upside down,' : ''} points to ${esc(say.stands)}.</p><p class="asks-you"><b>What it asks of you.</b> ${esc(say.asks)}</p>` : ''}
    <p class="muted small">${reversed ? 'Upside down, a card’s force is blocked, turned inward or delayed. ' : ''}${card.arcana === 'major' ? `In the picture: ${esc(showsOf(card))}` : reversed ? `Upright, the tradition describes it like this: ${esc(card.meaning)}` : `In the tradition’s own words: ${esc(card.meaning)}`}</p>
    <p><a href="cards.html#${esc(card.id)}">More about this card</a></p>`;
  // On a phone the words open under the card, so bring them into view once the card has turned.
  const text = $('#day-text'), smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => text.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'nearest' }), 450);
});
