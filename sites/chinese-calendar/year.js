// year.js — one Chinese year laid out: its months, its festivals, and the solar terms of the Gregorian year it begins in.
import { $, esc, icon, todayIn, iso, ordinal } from '../_kit/kit.js';
import { lunarDate, lunarYear, festivalsOfYear, solarTerms, yearCycle, BRANCHES, FIRST_YEAR, LAST_YEAR } from './engine.js';
import { mount, dateWords, weekdayWord, han } from './site.js';

mount('year.html');
$('#y-prev').innerHTML = icon('left'); $('#y-next').innerHTML = icon('right');

const today = todayIn(), thisYear = lunarDate(today).relatedYear;
const valid = y => Number.isInteger(y) && y >= FIRST_YEAR && y <= LAST_YEAR;
let y = +new URLSearchParams(location.search).get('y'); if (!valid(y)) y = thisYear;
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const clock = (date, timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
const localDay = (date, timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short' }).format(date);
const dayLink = day => `<a href="index.html?d=${iso(day)}">${esc(dateWords(day))}</a>`;

function render() {
  const year = lunarYear(y), c = year.cycle, now = y === thisYear;
  $('#y-kicker').textContent = `${y}${now ? ', this year' : ''}`;
  $('#y-title').textContent = `Year of the ${c.animal}.`;
  $('#y-line').innerHTML = `${han(c.han + '年')} ${esc(c.pinyin)}: the ${esc(c.element)} ${esc(c.animal)}, a ${c.polarity} year.`;
  $('#y-input').value = y;
  $('#y-facts').innerHTML = [
    ['New Year’s Day', dateWords(year.newYear), weekdayWord(year.newYear)],
    ['Last day', dateWords(year.lastDay), `New Year’s Eve, ${weekdayWord(year.lastDay)}`],
    ['Length', `${year.days} days`, year.leapMonth ? `13 months: the ${ordinal(year.leapMonth)} month comes twice` : '12 months, no leap month'],
    ['In the count of sixty', `Number ${c.index + 1}`, `The same name returns in ${y + 60} and was last used in ${y - 60}`],
  ].map(([k, v, s]) => `<div><dt>${k}</dt><dd>${esc(v)}<small>${esc(s)}</small></dd></div>`).join('');
  $('#y-months').innerHTML = year.months.map(q => `<tr><td>${esc(q.name)} <span class="only-phone">${han(q.han)}</span></td><td class="not-phone">${han(q.han)}</td><td>${dayLink(q.start)}</td><td>${q.length} <span class="muted">${q.length === 30 ? 'long' : 'short'}</span></td></tr>`).join('');
  $('#y-fests').innerHTML = festivalsOfYear(y).map(f => `<tr><td>${esc(f.name)} <span class="only-phone">${han(f.han)}</span><br><span class="muted small">${esc(f.why)}</span></td><td class="not-phone">${han(f.han)}</td><td>${esc(f.lunar)}</td><td>${dayLink(f.day)}<br><span class="muted small">${weekdayWord(f.day)}</span></td></tr>`).join('');
  $('#y-terms-note').textContent = `The Sun reaches each 15° of its yearly round at these moments in ${y}. A term’s date is its date in Beijing; the last column is the same moment on your clock (${zone.replace(/_/g, ' ')}).`;
  const t = today, isNow = term => y === t.y && term === [...solarTerms(y)].reverse().find(x => x.day.m < t.m || (x.day.m === t.m && x.day.d <= t.d));
  $('#y-terms').innerHTML = solarTerms(y).map(term => `<tr${isNow(term) ? ' class="is-now"' : ''}><td>${esc(term.name)} <span class="only-phone">${han(term.han)}</span>${isNow(term) ? ' <span class="tag">now</span>' : ''}</td><td class="not-phone">${han(term.han)}</td><td>${dayLink(term.day)}</td><td>${clock(term.instant, 'Asia/Shanghai')}</td><td>${esc(localDay(term.instant, zone))}, ${clock(term.instant, zone)}</td></tr>`).join('');
  $('#y-animals').innerHTML = BRANCHES.map((b, i) => {
    // the nearest year of this animal, looking forward from the year shown
    let near = y; while (yearCycle(near).animal !== b[2]) near++;
    if (near > LAST_YEAR) near -= 12;
    const list = [near - 12, near, near + 12].filter(valid);
    return `<a href="year.html?y=${near}"${near === y ? ' aria-current="true"' : ''}><b>${esc(b[2])} ${han(b[1])}</b><span>${list.join(', ')}</span></a>`;
  }).join('');
  document.title = `${y}: Year of the ${c.animal} (${c.han}) | Chinese Calendar`;
}
function go(next) { if (!valid(next)) return; y = next; history.replaceState(null, '', y === thisYear ? location.pathname : `${location.pathname}?y=${y}`); render(); }
$('#y-prev').addEventListener('click', () => go(y - 1));
$('#y-next').addEventListener('click', () => go(y + 1));
$('#y-now').addEventListener('click', () => go(thisYear));
$('#y-form').addEventListener('submit', e => { e.preventDefault(); go(Math.round(+$('#y-input').value)); });
$('#y-animals').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); go(+new URL(a.href).searchParams.get('y')); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
render();
