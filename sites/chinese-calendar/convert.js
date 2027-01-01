// convert.js — three small tools on one page. Each answers as the reader types.
import { $, esc, todayIn, fromISO, iso, ordinal } from '../_kit/kit.js';
import { lunarDate, lunarYear, toCivil, dayCycle, FIRST_YEAR, LAST_YEAR } from './engine.js';
import { mount, dateWords, weekdayWord, han } from './site.js';

mount('convert.html');
const today = todayIn(), now = lunarDate(today);
const ok = d => d && d.y >= FIRST_YEAR && d.y <= LAST_YEAR;
const sorry = `<p class="muted">Choose a date from ${FIRST_YEAR} to ${LAST_YEAR}.</p>`;

// ---- 1. a date to its lunar date
function fromGregorian() {
  const d = fromISO($('#g-date').value);
  if (!ok(d)) { $('#g-out').innerHTML = sorry; return; }
  const l = lunarDate(d), dc = dayCycle(d);
  $('#g-out').innerHTML = `<p class="kicker">${esc(weekdayWord(d))}, ${esc(dateWords(d))}</p><h3>${esc(l.monthName)}, day ${l.day}</h3><p class="big-han">${han(l.han)}</p>
    <p>Year of the ${esc(l.cycle.element)} ${esc(l.cycle.animal)}, ${esc(l.cycle.pinyin)}. The day is ${han(dc.han)} ${esc(dc.pinyin)}.</p><p><a href="index.html?d=${iso(d)}">Read this day in full</a></p>`;
}
$('#g-date').value = iso(today);
$('#g-date').addEventListener('input', fromGregorian);
fromGregorian();

// ---- 2. a lunar date back to the calendar
function fillMonths() {
  const y = Math.round(+$('#l-year').value), sel = $('#l-month'), keep = sel.value;
  if (!(y >= FIRST_YEAR && y <= LAST_YEAR)) { sel.innerHTML = ''; $('#l-year-note').textContent = ''; return null; }
  const year = lunarYear(y);
  sel.innerHTML = year.months.map(q => `<option value="${q.month}${q.leap ? 'L' : ''}">${esc(q.name)} · ${esc(q.han)}</option>`).join('');
  if ([...sel.options].some(o => o.value === keep)) sel.value = keep;
  $('#l-year-note').textContent = `${y} is the year of the ${year.cycle.animal} (${year.cycle.han}). It begins on ${dateWords(year.newYear)}${year.leapMonth ? ` and has a leap ${ordinal(year.leapMonth)} month` : ''}.`;
  return year;
}
function fillDays(year) {
  const sel = $('#l-day'), keep = +sel.value || 1, v = $('#l-month').value, q = year && year.months.find(z => `${z.month}${z.leap ? 'L' : ''}` === v);
  const n = q ? q.length : 30;
  sel.innerHTML = Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  sel.value = String(Math.min(keep, n));
}
function fromLunar() {
  const y = Math.round(+$('#l-year').value), v = $('#l-month').value, day = +$('#l-day').value;
  if (!(y >= FIRST_YEAR && y <= LAST_YEAR) || !v) { $('#l-out').innerHTML = sorry; return; }
  const d = toCivil(y, parseInt(v, 10), v.endsWith('L'), day);
  if (!d) { $('#l-out').innerHTML = '<p class="muted">That month has no such day.</p>'; return; }
  const l = lunarDate(d);
  $('#l-out').innerHTML = `<p class="kicker">${han(l.han)}</p><h3>${esc(dateWords(d))}</h3><p>${esc(weekdayWord(d))}.</p><p><a href="index.html?d=${iso(d)}">Read this day in full</a></p>`;
}
$('#l-year').value = now.relatedYear;
{ const year = fillMonths(); $('#l-month').value = `${now.month}${now.leap ? 'L' : ''}`; fillDays(year); $('#l-day').value = String(now.day); fromLunar(); }
$('#l-year').addEventListener('input', () => { fillDays(fillMonths()); fromLunar(); });
$('#l-month').addEventListener('change', () => { const y = Math.round(+$('#l-year').value); fillDays(y >= FIRST_YEAR && y <= LAST_YEAR ? lunarYear(y) : null); fromLunar(); });
$('#l-day').addEventListener('change', fromLunar);

// ---- 3. the animal of a birthday
$('#b-date').addEventListener('input', () => {
  const d = fromISO($('#b-date').value);
  if (!ok(d)) { $('#b-out').innerHTML = sorry; return; }
  const l = lunarDate(d), year = lunarYear(l.relatedYear), early = l.relatedYear !== d.y;
  $('#b-out').innerHTML = `<h3>The ${esc(l.cycle.animal)}.</h3><p class="big-han">${han(l.cycle.han + '年')}</p>
    <p>You were born in the year of the ${esc(l.cycle.element)} ${esc(l.cycle.animal)} (${esc(l.cycle.pinyin)}), which ran from ${esc(dateWords(year.newYear))} to ${esc(dateWords(year.lastDay))}.${early ? ` Your birthday falls before that year’s New Year, so it belongs to ${l.relatedYear}, not ${d.y}.` : ''}</p>
    <p class="muted">Your lunar birthday is ${esc(l.monthName)}, day ${l.day}. Some almanacs change the animal at the Start of Spring, around 4 February, instead of at New Year.</p>
    <p><a href="year.html?y=${l.relatedYear}">See the whole year ${l.relatedYear}</a></p>`;
});
