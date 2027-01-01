// year.js — the Year page: the lunar months, the Sun's twelve signs and the civil calendar.
import { $, esc, icon, todayIn } from '../_kit/kit.js';
import { lunarMonths, sankrantis, yearsFor, lunarMonthAt, nationalDate, civilDay, FIRST_YEAR, LAST_YEAR } from './engine.js';
import { mount, getPlace, placeChooser, moment, deva, dateWords } from './site.js';

mount('year.html');

let place = getPlace();
const thisYear = todayIn(place.timeZone).y;
const clamp = y => Math.max(FIRST_YEAR, Math.min(LAST_YEAR, Math.round(Number(y)) || thisYear));
let year = clamp(new URLSearchParams(location.search).get('y') || thisYear);
$('#y-prev').innerHTML = icon('left'); $('#y-next').innerHTML = icon('right');

function render() {
  const tz = place.timeZone, months = lunarMonths(year), suns = sankrantis(year);
  const chaitra = months.find(m => m.index === 0 && !m.adhika && civilDay(m.start, tz).y === year);
  const after = chaitra ? yearsFor({ y: year, m: 6, d: 1 }, lunarMonthAt(new Date(Date.UTC(year, 5, 1)))) : null;
  const extra = months.filter(m => m.adhika && civilDay(m.start, tz).y === year);
  $('#y-kicker').textContent = `The year ${year}`;
  $('#y-title').textContent = after ? `Shaka ${after.shaka}, Vikram ${after.vikram}` : `The year ${year}`;
  $('#y-line').innerHTML = chaitra && after ? `The lunar new year falls at the new moon of ${esc(moment(chaitra.start, tz))}, and begins the year named ${esc(after.samvatsara)}. ${extra.length ? `This year has an extra month, ${esc(extra.map(m => m.label).join(' and '))}, so it has thirteen lunar months.` : 'It has twelve lunar months.'}` : '';
  $('#y-months tbody').innerHTML = months.map(m => `<tr><th scope="row">${esc(m.label)} ${deva((m.adhika ? 'अधिक ' : '') + m.deva)}${m.adhika ? '<small>An extra month</small>' : m.nija ? '<small>The regular month</small>' : m.index === 0 ? '<small>The lunar new year</small>' : ''}</th><td>${esc(moment(m.start, tz))}</td><td>${esc(moment(m.full, tz))}</td><td>${esc(moment(m.end, tz))}</td></tr>`).join('');
  $('#y-suns tbody').innerHTML = suns.map(s => `<tr><th scope="row">${esc(s.name)} ${deva(s.deva)}<small>${esc(s.english)}</small></th><td>${esc(moment(s.moment, tz))}</td><td><span class="tri">${esc(s.tamil)} <small>Tamil</small></span><span class="tri">${esc(s.malayalam)} <small>Malayalam</small></span><span class="tri">${esc(s.bengali)} <small>Bengali</small></span></td></tr>`).join('');
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0, first = { y: year, m: 3, d: leap ? 21 : 22 }, jan = nationalDate({ y: year, m: 1, d: 1 });
  $('#y-civil').innerHTML = [
    ['Chaitra 1', dateWords(first), `The first day of Shaka ${year - 78} in the civil calendar${leap ? ', a leap year, so Chaitra has 31 days' : ''}.`],
    ['1 January', `${jan.day} ${esc(jan.monthName)} ${jan.year}`, 'The civil date on the first day of the Gregorian year.'],
    ['Month lengths', '30 or 31 days', 'Vaisakha to Bhadra have 31 days, the rest 30.'],
  ].map(([k, v, s]) => `<div><dt>${k}</dt><dd>${v}<small>${s}</small></dd></div>`).join('');
  $('#y-pick').value = year;
  document.title = `${year}: lunar months and sankrantis | Indian Calendar`;
  history.replaceState(null, '', year === thisYear ? location.pathname : `${location.pathname}?y=${year}`);
}
const go = y => { year = clamp(y); render(); };
placeChooser($('#place'), place, next => { place = next; render(); });
$('#y-prev').addEventListener('click', () => go(year - 1));
$('#y-next').addEventListener('click', () => go(year + 1));
$('#y-form').addEventListener('submit', e => { e.preventDefault(); go($('#y-pick').value); });
render();
