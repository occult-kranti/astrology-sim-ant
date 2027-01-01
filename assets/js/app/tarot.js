// ============================================================================
//  tarot.js — drives pages/tarot.html. Choose a spread, shuffle & draw from the
//  78-card deck (optionally with reversals), and the engine (core/tarot.js)
//  lays each card in its position, reads the Golden Dawn elemental dignities
//  between neighbours, and reports the spread's balance. The diviner AI panel
//  narrates it. The SHUFFLE/DRAW (randomness) lives HERE; the engine is pure.
//
//  HONEST FRAMING: Tarot cartomancy has no demonstrated predictive validity —
//  a historical symbolic system shown for study, described never prescribed.
// ============================================================================
import { tarotReading, SPREADS, SPREAD_KEYS } from '../core/tarot.js';
import { TAROT_DECK, DECK_IDS, SUITS } from '../core/data/tarot-deck.js';
import { cardSVG } from '../core/tarot-face.js';
import { autolinkResultPanels } from './shared.js';
import { initDivinationAssistant } from './divination-assistant.js';
import { renderCastHour } from './cast-hour.js';
import { watchHand, plainShuffle, shuffleFairly, workbenchSources, sourcesLine } from './chance.js';
import { openDeck, showProof } from './pick-deck.js';
import { copyShareLink, readStateFromURL, downloadText } from './state.js';

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const REL_LABEL = { reinforce: 'reinforce', strengthen: 'strengthen', weaken: 'weaken', neutral: 'neutral' };

let reading = null, spreadKey = 'three', question = '', reversalsOn = true;
let lastDraws = null;                 // the drawn cards of the current spread (for share/export)
let divAssistant = null;
const subscribers = [];

// --- the shuffle (the randomness lives in the app; see chance.js) -------------
const dealt = (order, count, reversals) => order.slice(0, count).map(c => ({ id: c.id, reversed: !!reversals && c.reversed }));
let drawing = false, picker = null, lastWay = 'draw';

// The back of a card on the picking table: the compass star on ruled paper, in the same ink as the faces.
const BACK = `center / 100% 100% no-repeat url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 200"><defs><pattern id="r" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" stroke="#24170e" stroke-width=".7" opacity=".55"/></pattern></defs><rect width="120" height="200" rx="4" fill="#f3e7cd"/><rect x="9" y="9" width="102" height="182" fill="url(#r)" stroke="#98291b" stroke-width="2"/><circle cx="60" cy="100" r="33" fill="#f3e7cd" stroke="#24170e" stroke-width="2"/><path d="M60 74l5.400 20.600L86 100l-20.600 5.400L60 126l-5.400-20.600L34 100l20.600-5.400z" fill="#24170e"/><rect x=".7" y=".7" width="118.600" height="198.600" rx="3.500" fill="none" stroke="#24170e" stroke-width="1.400"/></svg>')}")`;

export function initTarot() {
  try { renderCastHour('cast-hour'); } catch { /* non-fatal */ }
  $('tarot-spread').innerHTML = SPREAD_KEYS.map(k => `<option value="${k}">${esc(SPREADS[k].name)}</option>`).join('');
  $('tarot-spread').value = 'three';
  renderReference();
  watchHand();   // the reader's own movements are one of the things a shuffle is mixed from (chance.js)
  $('tarot-pick-own').addEventListener('click', pickOwn);

  // the draw button is type=submit, so the form-submit handler covers both click
  // and Enter — a separate click handler would fire draw() twice.
  $('tarot-form').addEventListener('submit', e => { e.preventDefault(); draw(); });
  $('tarot-spread').addEventListener('change', () => { $('tarot-spread-desc').textContent = SPREADS[$('tarot-spread').value].description; if (picker) picker.set(wanted()); });
  $('tarot-reversals').addEventListener('change', () => { reversalsOn = $('tarot-reversals').checked; });
  $('tarot-spread-desc').textContent = SPREADS.three.description;

  // "Reveal instantly" skip affordance: drop the staged flag so every card snaps
  // to its final state (the DS2 .stage-figure default is opacity 1).
  const revealBtn = $('tarot-reveal');
  if (revealBtn) revealBtn.addEventListener('click', () => { const s = $('tarot-stage'); if (s) s.classList.remove('is-staged'); });

  document.addEventListener('click', e => {
    const chip = e.target.closest && e.target.closest('.tarot-explain');
    if (chip && divAssistant) divAssistant.prefill(chip.getAttribute('data-q'));
  });

  divAssistant = initDivinationAssistant({
    kind: 'tarot',
    getReading: () => currentReading(),
    subscribeReading: cb => subscribers.push(cb),
  });

  mountOracleBar();   // the share/download actions now live on the sticky oracle bar

  if (!restoreFromURL()) firstDraw(); // a shared spread, else a first draw on load (pure compute, no network)
}

// --- the oracle action bar (ui3-spec §8): [Cast again][Copy link][⤓ Download MD]
// [Ask the diviner]. The old in-form share/download buttons MOVED here (same
// handlers — copyShareLink still writes the shareable link, restore is unchanged).
let oracleBar = null;
const oracleMotionOK = () => { try { return matchMedia('(prefers-reduced-motion: no-preference)').matches; } catch { return false; } };
async function mountOracleBar() {
  const host = $('tarot-actionbar');
  if (!host) return;
  const mod = await import('./action-bar.js').catch(() => null);
  if (!mod || !mod.mountActionBar) return;
  oracleBar = mod.mountActionBar(host, {
    variant: 'oracle',
    oracleActions: [
      { id: 'tarot-ab-recast', label: 'Cast again' },
      { id: 'tarot-ab-copylink', label: 'Copy link' },
      { id: 'tarot-ab-md', label: '⤓ Download MD' },
      { id: 'tarot-ab-diviner', label: 'Ask the diviner' },
    ],
    summary: () => ({ verdict: '', text: reading ? `${reading.spread.name} laid.` : '' }),
  });
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', fn); };
  on('tarot-ab-recast', () => (lastWay === 'pick' ? pickOwn() : draw()));
  on('tarot-ab-copylink', () => copyShareLink($('tarot-share-status'), shareState()));
  on('tarot-ab-md', () => downloadText(toMarkdown(), 'tarot-reading.md', 'text/markdown;charset=utf-8'));
  on('tarot-ab-diviner', () => askDiviner());
  promoteDivinerInput();
  if (reading) oracleBar.show();   // an auto-draw already ran before the import resolved
}
// Move the diviner's "Connect an AI" settings fieldset below the ask box so the
// textarea is the panel's primary/first control — and so the sticky action bar
// reliably hides when the ask box takes focus at 390 px (the config inputs
// otherwise precede the textarea in the DOM). Nodes keep their wired listeners.
function promoteDivinerInput() {
  try { const dv = document.getElementById('dv-assistant'); const fs = dv && dv.querySelector('fieldset'); if (dv && fs) dv.appendChild(fs); } catch { /* non-fatal */ }
}
function askDiviner() {
  const c = $('dv-assistant-card'); if (!c) return;
  try { c.scrollIntoView({ behavior: oracleMotionOK() ? 'smooth' : 'auto', block: 'start' }); } catch { /* */ }
  const t = c.querySelector('textarea, input'); if (t) { try { t.focus(); } catch { /* */ } }
}

// --- share & export -----------------------------------------------------------
// the share-link carries the spread, the exact drawn cards (with reversals) and
// the question — so a spread can be reproduced exactly on another device.
function shareState() {
  if (!lastDraws) return {};
  return { ts: spreadKey, td: lastDraws.map(d => d.id + (d.reversed ? '.r' : '')).join(','), tq: question || '' };
}
function restoreFromURL() {
  try {
    const st = readStateFromURL(['ts', 'td', 'tq']);
    if (!st || !st.ts || !st.td || !SPREADS[st.ts]) return false;
    const draws = st.td.split(',').map(tok => { const rev = tok.endsWith('.r'); return { id: rev ? tok.slice(0, -2) : tok, reversed: rev }; });
    if (draws.length !== SPREADS[st.ts].count) return false;
    spreadKey = st.ts; $('tarot-spread').value = st.ts;
    $('tarot-spread-desc').textContent = SPREADS[st.ts].description;
    if (st.tq) { $('tarot-question').value = st.tq; }
    question = st.tq || '';
    computeFromDraws(draws);
    return reading != null;
  } catch { return false; }
}
function toMarkdown() {
  if (!reading) return '# Tarot — no spread yet\n';
  const r = reading;
  return [
    `# Tarot — ${r.spread.name}`,
    question ? `**Question:** ${question}` : '',
    '',
    ...r.cards.map(c => `- **${c.n}. ${c.position}** — ${c.card.name}${c.reversed ? ' (reversed)' : ''}: ${(c.text || []).join(', ')}. ${c.meaning}`),
    '',
    r.dignities.length ? '## Elemental dignities' : '',
    ...r.dignities.map(d => `- ${d.relation}: ${d.between[0]} & ${d.between[1]} (${d.positions.join(' / ')})`),
    '',
    r.summaryLines.length ? '## The spread at a glance' : '',
    ...r.summaryLines.map(s => `- ${s}`),
    '',
    `> ${r.note}`,
    `> — ${r.cite}`,
    '',
    '*A historical divinatory art of no demonstrated validity — described for study, never prescribed.*',
    `*Drawn at ${new Date().toISOString()} on The Astrologer's Workbench.*`,
  ].filter(l => l !== '').join('\n');
}

function currentReading() { return reading ? { kind: 'tarot', question, spreadKey, reading } : null; }
function notify() { const r = currentReading(); subscribers.forEach(cb => { try { cb(r); } catch { /* non-fatal */ } }); }

function readForm() {
  spreadKey = $('tarot-spread').value;
  reversalsOn = $('tarot-reversals').checked;
  question = $('tarot-question').value.trim();
}
// The spread that is on the page when it opens: dealt at once, with the browser's own generator and no network.
function firstDraw() { readForm(); computeFromDraws(dealt(plainShuffle(DECK_IDS), SPREADS[spreadKey].count, reversalsOn)); }
async function draw() {
  if (drawing) return;
  if (picker) picker.close();
  drawing = true; lastWay = 'draw';
  const button = $('tarot-draw'), words = button.textContent;
  button.disabled = true; button.textContent = 'Shuffling…';
  const result = await shuffleFairly(DECK_IDS, workbenchSources());
  button.disabled = false; button.textContent = words; drawing = false;
  readForm();
  computeFromDraws(dealt(result.order, SPREADS[spreadKey].count, reversalsOn));
  told(result, null);
}
// What the shuffle was mixed from, and, when the reader picked, the sealed order to check it by.
function told(result, proof) {
  $('tarot-sources').hidden = !result; $('tarot-sources').textContent = result ? sourcesLine(result) : '';
  showProof($('tarot-proof'), proof, { words: WORDS });
}

// --- or the reader picks: the whole deck, shuffled in front of them (pick-deck.js) ---
const WORDS = { one: 'card', many: 'cards', all: 'the whole deck' };
const wanted = () => { const s = SPREADS[$('tarot-spread').value]; return { need: s.count, places: s.positions.map(p => p.label) }; };
function pickOwn() {
  const show = el => el.scrollIntoView({ behavior: oracleMotionOK() ? 'smooth' : 'auto', block: 'start' });
  if (drawing) return;
  if (picker) { show($('tarot-pick-card')); return; }
  lastWay = 'pick'; $('tarot-pick-card').hidden = false;
  $('tarot-pick-card').classList.remove('is-bare');   // chrome.js hides a section that is only a heading, and would show this one a moment too late to scroll to
  $('tarot-stage').hidden = true;
  const done = () => { picker = null; $('tarot-pick-card').hidden = true; $('tarot-stage').hidden = false; };
  picker = openDeck($('tarot-pick'), {
    items: TAROT_DECK.map(c => ({ id: c.id, name: c.name, face: () => cardSVG(c) })), ...wanted(), back: BACK, words: WORDS,
    options: workbenchSources(), upsideDown: () => $('tarot-reversals').checked,
    onLay: (picked, proof) => { done(); readForm(); computeFromDraws(picked); told(proof.result, proof); show($('tarot-stage')); },
    onClose: () => { done(); $('tarot-pick-own').focus({ preventScroll: true }); },
  });
  show($('tarot-pick-card'));
}
function computeFromDraws(draws) {
  try { reading = tarotReading(spreadKey, draws, { question }); }
  catch (e) { $('tarot-out').innerHTML = `<p class="muted">Could not lay the spread (${esc(e.message)}).</p>`; reading = null; return; }
  lastDraws = draws;
  told(null, null);
  render();
  notify();
}

// --- rendering --------------------------------------------------------------
function cardFace(c, opts = {}) {
  const card = c.card;
  return `<div class="tarot-card"><div class="tarot-card-inner" style="transform:${`${opts.rotated ? 'rotate(90deg) ' : ''}${c.reversed ? 'rotate(180deg)' : ''}` || 'none'}">${cardSVG(card)}</div>
    <div class="tarot-cname">${esc(card.name)}${c.reversed ? '<span class="muted">, reversed</span>' : ''}</div></div>`;
}

function render() {
  const r = reading;
  // the laid-out board
  const tall = spreadKey === 'celticCross' ? 44 : (spreadKey === 'horseshoe' ? 30 : 20);
  // Each slot is absolutely positioned (its own translate centres it); the card +
  // label ride an inner `.stage-figure` so the DS2 casting-stage can reveal them in
  // reading order (`--stage-i` = position index) without disturbing that centring.
  const board = r.cards.map(c => {
    const style = `style="position:absolute; left:${(c.x * 100).toFixed(1)}%; top:${(c.y * 100).toFixed(1)}%; transform:translate(-50%,-50%);"`;
    return `<div class="tarot-slot" ${style}>
      <div class="stage-figure" style="--stage-i:${c.n - 1}">
        <div class="tarot-pos">${esc(c.position)}</div>
        ${cardFace(c, { rotated: c.rotated })}</div></div>`;
  }).join('');
  $('tarot-board').innerHTML = `<div class="tarot-board${r.cards.length <= 3 ? ' is-few' : ''}" style="height:${tall}rem">${board}</div>`;

  // arm the staged reveal (idempotent; DS2 CSS is instant under reduced-motion)
  // and announce the keynote card on the live region.
  const stage = $('tarot-stage');
  if (stage) stage.classList.add('is-staged');
  const sv = $('tarot-stage-verdict');
  if (sv && r.cards[0]) sv.textContent = `${r.spread.name} laid — ${r.cards[0].position}: ${r.cards[0].card.name}${r.cards[0].reversed ? ' (reversed)' : ''}.`;

  // per-position reading
  $('tarot-out').innerHTML = `
    ${r.summaryLines.length ? `<p class="small"><b>The spread at a glance:</b></p><ul class="clean small">${r.summaryLines.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    <div class="tarot-positions">${r.cards.map(c => {
      const chip = `Read the card ${c.card.name}${c.reversed ? ' (reversed)' : ''} in the position "${c.position}" (${c.positionMeaning}): its Golden Dawn correspondence ${c.card.astro || ''}${c.card.hebrew ? ', Hebrew letter ' + c.card.hebrew : ''}, and how the tradition reads it here. Describe as history; do not forecast.`;
      return `<div class="tarot-pos-row"><div class="tarot-mini"${c.reversed ? ' style="rotate:180deg"' : ''}>${cardSVG(c.card)}</div><div>
        <div class="tarot-pos-h"><b>${esc(c.n)}. ${esc(c.position)}</b> — ${esc(c.card.name)}${c.reversed ? ' <span class="muted">(reversed)</span>' : ''}
          <button type="button" class="btn sm tarot-explain" data-q="${esc(chip)}">Ask about it</button></div>
        <div class="small muted">${esc(c.positionMeaning)}</div>
        <div class="small"><b>${esc((c.text || []).join(', '))}.</b> ${esc(c.meaning)}</div>
      </div></div>`;
    }).join('')}</div>
    ${r.dignities.length ? `<p class="small" style="margin-top:.6rem"><b>Elemental dignities</b> (Golden Dawn — how neighbours strengthen or weaken):</p>
      <ul class="clean small">${r.dignities.map(d => `<li><b>${esc(REL_LABEL[d.relation] || d.relation)}</b> — ${esc(d.between[0])} &amp; ${esc(d.between[1])} (${esc(d.positions.join(' / '))}): ${esc(d.note)}</li>`).join('')}</ul>` : ''}
    <p class="small muted"><b>How a reading works:</b> ${esc(r.note)} <span class="muted">— ${esc(r.cite)}</span></p>`;

  try { autolinkResultPanels(['tarot-out']); } catch { /* non-fatal */ }
  if (oracleBar) oracleBar.show();
}

function renderReference() {
  const byArc = { major: TAROT_DECK.filter(c => c.arcana === 'major'), wands: [], cups: [], swords: [], pentacles: [] };
  for (const c of TAROT_DECK) if (c.arcana === 'minor') byArc[c.suit].push(c);
  const section = (title, cards) => `<details class="small"><summary><b>${esc(title)}</b> (${cards.length})</summary>
    <div class="tarot-ref-grid">${cards.map(c => `<div class="tarot-ref-card"><div class="tarot-mini">${cardSVG(c)}</div><div>
      <b>${esc(c.name)}</b> <span class="muted">${esc(c.astro || '')}${c.hebrew ? ' · ' + esc(c.hebrew) : ''}</span>
      <div class="small">${esc((c.upright || []).join(', '))}.<br>Reversed: ${esc((c.reversed || []).join(', '))}.</div></div></div>`).join('')}</div></details>`;
  $('tarot-reference').innerHTML =
    section('Major Arcana', byArc.major) +
    section('Wands (Fire)', byArc.wands) + section('Cups (Water)', byArc.cups) +
    section('Swords (Air)', byArc.swords) + section('Pentacles (Earth)', byArc.pentacles);
}
