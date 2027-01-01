// guide.js — fills the guide's two lists from the same engine the Draw page uses,
// so the guide can never describe a spread the table doesn't lay.
import { SPREADS, SPREAD_KEYS } from '../../assets/js/core/tarot.js';
import { SUITS, TAROT_DECK } from '../../assets/js/core/data/tarot-deck.js';
import { cardSVG } from '../../assets/js/core/tarot-face.js';
import { $, esc } from '../_kit/kit.js';
import { mount } from './site.js';

mount('guide.html');

const NAME = { single: 'One card', three: 'Three cards', horseshoe: 'Horseshoe, five cards', celticCross: 'Celtic Cross, ten cards' };
$('#spread-guide').innerHTML = SPREAD_KEYS.map((k, i) => { const s = SPREADS[k]; return `<details class="fold"${i === 1 ? ' open' : ''}><summary>${NAME[k] || esc(s.name)}</summary>
  <p>${esc(s.description)}</p><div class="scroll-x"><table class="tbl"><thead><tr><th>Place</th><th data-l="">What it asks</th></tr></thead><tbody>${s.positions.map(p => `<tr><td>${p.n}. ${esc(p.label)}</td><td>${esc(p.meaning)}</td></tr>`).join('')}</tbody></table></div></details>`; }).join('');
$('#suits').innerHTML = Object.entries(SUITS).map(([key, s]) => { const ace = TAROT_DECK.find(c => c.suit === key && c.number === 1); return `<div class="sheet">${cardSVG(ace)}<b>${s.name} · ${s.element}</b><span>${esc(s.of[0].toUpperCase() + s.of.slice(1))}.</span></div>`; }).join('');
