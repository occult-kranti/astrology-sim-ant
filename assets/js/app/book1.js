// ============================================================================
//  book1.js — interactive references and calculators for Book I (Fundamentals):
//  the Table of Essential Dignities, the Dignity Calculator, the Planetary
//  Hours tool, and renderers for the signs/planets/houses reference pages.
// ============================================================================
import { getPlace } from './sky-now.js';
import { nearestTown } from '../core/cities.js';
import { planetDisc } from '../core/disc.js';
import { lonColor, inkOn } from '../core/hue.js';
import { esc } from './chrome.js';
import { bodyPosition, signOf, formatLon, norm360, PLANET_GLYPHS, SIGN_GLYPHS, SIGNS as SIGNNAMES } from '../core/astro.js';
import { essentialDignity, almuten } from '../core/dignities.js';
import {
  DOMICILE, DETRIMENT, EXALT_BY_SIGN, TRIPLICITY_BY_SIGN, TERMS, FACES, ORBS, ORBS_ALT, JOYS
} from '../core/data/dignities-data.js';
import { PLANETS, PLANET_LIST } from '../core/data/planets.js';
import { SIGNS, ELEMENTS, MODES } from '../core/data/signs.js';
import { HOUSES } from '../core/data/houses.js';
import { hoursTable, planetaryHour } from '../core/planetary-hours.js';
import { wireCitySelect, nowLocalFields } from './shared.js';

const $ = id => document.getElementById(id);
const PL = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
const G = p => PLANET_GLYPHS[p] || p;

// ---------------------------------------------------------------------------
//  The Table of Essential Dignities (all 12 signs)
// ---------------------------------------------------------------------------
export function renderDignityTable(el) {
  let html = `<table class="data"><thead><tr>
    <th class="l">Sign</th><th>Ruler</th><th>Exalt.</th><th>Tripl. (D/N)</th>
    <th class="l">Terms (Ptolemaic)</th><th class="l">Faces (10° each)</th><th>Detri.</th><th>Fall</th>
  </tr></thead><tbody>`;
  for (let s = 0; s < 12; s++) {
    const tri = TRIPLICITY_BY_SIGN[s];
    const ex = EXALT_BY_SIGN[s];
    const terms = TERMS[s].map(([p, a, b]) => `${G(p)}${b}`).join(' ');
    const faces = FACES[s].map(p => G(p)).join('&nbsp;&nbsp;');
    // fall = planet exalted opposite
    const fallEntry = EXALT_BY_SIGN[(s + 6) % 12];
    html += `<tr>
      <td class="l">${SIGN_GLYPHS[s]} ${SIGNNAMES[s]}</td>
      <td>${G(DOMICILE[s])}</td>
      <td>${ex ? G(ex.planet) + ' ' + ex.deg + '°' : '—'}</td>
      <td>${G(tri.day)}/${G(tri.night)}</td>
      <td class="l mono small">${terms}</td>
      <td class="l">${faces}</td>
      <td>${G(DETRIMENT[s])}</td>
      <td>${fallEntry ? G(fallEntry.planet) : '—'}</td>
    </tr>`;
  }
  html += '</tbody></table>';
  el.innerHTML = html;
}

// ---------------------------------------------------------------------------
//  Dignity Calculator
// ---------------------------------------------------------------------------
export function initDignityCalc() {
  $('d-planet').innerHTML = PL.map(p => `<option value="${p}">${G(p)} ${p}</option>`).join('');
  $('d-sign').innerHTML = SIGNNAMES.map((n, i) => `<option value="${i}">${SIGN_GLYPHS[i]} ${n}</option>`).join('');
  $('d-form').addEventListener('submit', e => { e.preventDefault(); runDignity(); });
  ['d-planet', 'd-sign', 'd-deg', 'd-sect'].forEach(id => $(id).addEventListener('change', runDignity));
  runDignity();
}
function runDignity() {
  const planet = $('d-planet').value;
  const sign = parseInt($('d-sign').value, 10);
  const deg = Math.min(29.99, Math.max(0, parseFloat($('d-deg').value) || 0));
  const isDay = $('d-sect').value === 'day';
  const lon = sign * 30 + deg;
  const ed = essentialDignity(planet, lon, isDay);
  const al = almuten(lon, isDay);
  $('d-result').innerHTML = `
    <p class="lede">${G(planet)} <b>${planet}</b> at <b>${formatLon(lon)}</b> (${isDay ? 'day' : 'night'} chart)</p>
    <table class="data" style="max-width:480px"><thead><tr><th class="l">Dignity / debility</th><th class="num">Points</th></tr></thead>
    <tbody>${ed.rows.map(r => `<tr><td class="l">${r.kind}</td><td class="${r.score >= 0 ? 'pos' : 'neg'} num">${r.score >= 0 ? '+' : ''}${r.score}</td></tr>`).join('')}
      <tr><td class="l"><b>Net essential score</b></td><td class="${ed.total >= 0 ? 'pos' : 'neg'} num"><b>${ed.total >= 0 ? '+' : ''}${ed.total}</b></td></tr>
    </tbody></table>
    <p class="small muted">Dispositor (lord of the sign): ${G(ed.dispositor)} ${ed.dispositor}.
      Almuten of this degree (planet with most dignity here): <b>${G(al.planet)} ${al.planet}</b> (score ${al.score}).</p>`;
}

// ---------------------------------------------------------------------------
//  Planetary Hours tool
// ---------------------------------------------------------------------------
export function initPlanetaryHours() {
  const n = nowLocalFields(), p = getPlace();
  $('ph-date').value = n.date; $('ph-lat').value = p ? p.lat : 51.5074; $('ph-lon').value = p ? p.lon : -0.1278;
  wireCitySelect($('ph-city'), $('ph-lat'), $('ph-lon'), null);
  $('ph-form').addEventListener('submit', e => { e.preventDefault(); runHours(); });
  $('ph-now').addEventListener('click', () => { $('ph-date').value = nowLocalFields().date; runHours(); });
  document.addEventListener('wb:place', e => { const v = e.detail; if (v?.guess && Number.isFinite(v.lat)) { $('ph-lat').value = v.lat; $('ph-lon').value = v.lon; $('ph-lat').dispatchEvent(new Event('wb:sync')); runHours(); } });
  runHours(); setInterval(() => { if (!document.hidden) runHours(); }, 60000);
}
let hoursTurn = 0;
async function runHours() {
  const my = ++hoursTurn, [y, mo, d] = $('ph-date').value.split('-').map(Number);
  const lat = parseFloat($('ph-lat').value), lon = parseFloat($('ph-lon').value);
  // Clock times are the town's own; the nearest listed town gives the time zone.
  let town = null; try { town = await nearestTown(lat, lon); } catch { /* the times stay in UTC */ }
  if (my !== hoursTurn) return;
  const zone = town?.timeZone || 'UTC', now = new Date(), noon = new Date(Date.UTC(y, mo - 1, d, 12, 0));
  const tbl = hoursTable(noon, lat, lon, { timeZone: zone });
  let cur = null; try { cur = planetaryHour(now, lat, lon, { timeZone: zone }); } catch { /* no sunrise there today */ }
  if (!tbl) { $('ph-current').innerHTML = ''; $('ph-result').innerHTML = '<p>The Sun does not both rise and set there on that day, so the old rule has no hours to give.</p>'; return; }
  const fmt = t => t.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: zone }), at = n => bodyPosition(n, now).lon;
  const the = x => x === 'Sun' || x === 'Moon' ? 'the ' + x : x, ends = tbl.rows.map((r, i) => tbl.rows[i + 1]?.start || tbl.nextRise), live = tbl.rows.findIndex((r, i) => now >= r.start && now < ends[i]);
  const span = cur && (cur.isNight ? [cur.sunset, cur.nextSunrise] : [cur.sunrise, cur.sunset]), end = cur && new Date(+span[0] + (span[1] - span[0]) * ((cur.hourNumber - 1) % 12 + 1) / 12);
  let next = null; if (end) try { next = planetaryHour(new Date(+end + 6e4), lat, lon, { timeZone: zone }); } catch { /* no next hour to name */ }
  $('ph-current').innerHTML = cur ? `<div class="ph-now">${planetDisc(cur.ruler, at(cur.ruler), 116)}<div><h2>The hour of ${the(cur.ruler)}</h2>
    <p>Until ${fmt(end)}${next ? `, then ${the(next.ruler)}` : ''}. Hour ${cur.hourNumber} of ${the(cur.dayRuler)}’s day, ${cur.hourLengthMinutes.toFixed(0)} minutes long.${live < 0 ? ' The table below is for the day you chose, which starts at sunrise.' : ''}</p></div></div>` : '';
  const total = tbl.nextRise - tbl.sunrise;
  $('ph-result').innerHTML = `<div class="ph-strip" aria-hidden="true">${tbl.rows.map((r, i) => `<i class="${r.night ? 'n' : ''}${i === live ? ' on' : ''}" style="flex:${(ends[i] - r.start) / total * 1000};background:${lonColor(at(r.ruler))};color:${inkOn(lonColor(at(r.ruler)))}">${G(r.ruler)}</i>`).join('')}</div>
    <p class="muted">Sunrise ${fmt(tbl.sunrise)}, sunset ${fmt(tbl.sunset)}, ${town ? `clock time in ${esc(town.name)}` : 'times in UTC'}. ${the(tbl.dayRuler).replace(/^t/, 'T')} rules the day because it rules the first hour.</p>
    <div class="ph-cols">${[0, 12].map(k => `<section><h3>${k ? 'Night' : 'Day'}</h3><ol start="${k + 1}">${tbl.rows.slice(k, k + 12).map((r, i) => `<li value="${r.hour}"${k + i === live ? ' aria-current="time"' : ''}>${planetDisc(r.ruler, at(r.ruler), 36)}<b>${r.ruler}</b><span>${fmt(r.start)}</span></li>`).join('')}</ol></section>`).join('')}</div>`;
}

// ---------------------------------------------------------------------------
//  Reference renderers (signs / planets / houses)
// ---------------------------------------------------------------------------
export function renderSigns(el) {
  el.innerHTML = SIGNS.map((s, i) => `<div class="card">
    <h3><span class="glyph-badge" style="font-size:1.4rem">${s.glyph}</span> ${s.name}
      <span class="pill">${s.element}</span><span class="pill">${s.mode}</span><span class="pill">${s.gender}</span></h3>
    <p class="small"><b>Ruler:</b> ${G(s.ruler)} ${s.ruler} · <b>Nature:</b> ${s.quality} · <b>Rules the body:</b> ${s.body}</p>
    <p class="small">${s.description}</p>
    <p class="small muted"><b>Diseases:</b> ${s.diseases}</p>
    <p class="small muted"><b>Places:</b> ${s.places}</p>
    <p class="small muted"><b>Countries:</b> ${s.countries}</p>
  </div>`).join('');
}
export function renderPlanets(el) {
  el.innerHTML = PLANET_LIST.map(p => `<div class="card">
    <h3><span class="glyph-badge">${p.glyph}</span> ${p.name} <span class="muted" style="font-size:.96rem">— ${p.title}</span></h3>
    <p class="small"><b>Nature:</b> ${p.nature}</p>
    <p class="small"><b>Rules:</b> ${p.houses} · <b>Exalt.:</b> ${p.exaltation} · <b>Detri.:</b> ${p.detriment} · <b>Fall:</b> ${p.fall} · <b>Joy:</b> ${p.joy}</p>
    <p class="small"><b>Well dignified:</b> ${p.wellDignified}</p>
    <p class="small"><b>Ill dignified:</b> ${p.illDignified}</p>
    <p class="small muted"><b>Corporature:</b> ${p.corporature}</p>
    <p class="small muted"><b>Men &amp; professions:</b> ${p.men}</p>
    <p class="small muted"><b>Diseases:</b> ${p.diseases}</p>
    <p class="small muted">${p.associations}</p>
  </div>`).join('');
}
export function renderHouses(el) {
  el.innerHTML = HOUSES.map(h => `<div class="card">
    <h3>${h.n}. ${h.name} ${h.angle ? `<span class="pill">${h.angle}</span>` : ''}<span class="pill">${h.type}</span></h3>
    <p class="small"><b>Signifies:</b> ${h.signifies}</p>
    <p class="small muted"><b>Co-significators:</b> ${h.cosig}${h.joy ? ` · <b>Joy of:</b> ${G(h.joy)} ${h.joy}` : ''} · <b>Body:</b> ${h.bodyPart}</p>
  </div>`).join('');
}
