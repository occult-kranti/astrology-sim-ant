// today.js — the Today page: one day read in full, and the month around it.
import { $, $$, esc, icon, onSwipe, todayIn, fromISO, iso, addDays, monthGrid, weekday, WEEKDAYS, MONTHS, ordinal } from '../_kit/kit.js';
import { lunarDate, lunarYear, termOn, termAround, festivalOn, nextFestival, dayCycle, moonOn, daysBetween, FIRST_YEAR, LAST_YEAR } from './engine.js';
import { mount, dateWords, dateShort, han, inDays, moonSVG } from './site.js';

mount('index.html');

const today = todayIn();
const same = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;
const clamp = day => day.y < FIRST_YEAR ? { y: FIRST_YEAR, m: 1, d: 1 } : day.y > LAST_YEAR ? { y: LAST_YEAR, m: 12, d: 31 } : day;
let day = clamp(fromISO(new URLSearchParams(location.search).get('d')) || today), shownMonth = { y: day.y, m: day.m };
let script = 'num';
try { script = localStorage.getItem('cc:script') || ((navigator.language || '').startsWith('zh') ? 'han' : 'num'); } catch { /* keep numbers */ }

$('#d-prev').innerHTML = icon('left'); $('#d-next').innerHTML = icon('right'); $('#m-prev').innerHTML = icon('left'); $('#m-next').innerHTML = icon('right');

function renderDay() {
  const l = lunarDate(day), year = lunarYear(l.relatedYear), term = termAround(day), begins = termOn(day), fest = festivalOn(day, l), next = nextFestival(day), moon = moonOn(day), dc = dayCycle(day);
  const toNewYear = l.relatedYear < LAST_YEAR ? lunarYear(l.relatedYear + 1) : null;
  $('#d-date').innerHTML = `${esc(WEEKDAYS[weekday(day)])}, ${esc(dateWords(day))}${same(day, today) ? ' <span class="tag">today</span>' : ''}${fest ? ` <span class="tag red">${esc(fest.name)}</span>` : ''}`;
  $('#d-title').textContent = `${l.monthName}, day ${l.day}`;
  $('#d-han').textContent = `${l.monthHan}${l.dayHan}`;
  $('#d-line').innerHTML = `Year of the ${esc(l.cycle.animal)}: ${han(l.cycle.han + '年')}, the ${esc(l.cycle.element)} ${esc(l.cycle.animal)}.${fest ? ` ${esc(fest.name)} ${han(fest.han)}: ${esc(fest.why.toLowerCase())}.` : ''}`;
  $('#d-seal').innerHTML = `${esc(l.cycle.han)}<small>${esc(l.cycle.animal)}</small>`;
  const facts = [
    ['Solar term', `${esc(term.current.name)} ${han(term.current.han)}`, begins ? `Begins today. Next is ${esc(term.next.name)} ${han(term.next.han)} on ${dateShort(term.next.day)}.` : `Since ${dateShort(term.current.day)}. Next is ${esc(term.next.name)} ${han(term.next.han)} on ${dateShort(term.next.day)}, ${inDays(term.daysToNext)}.`],
    ['Moon', `${moonSVG(moon.phase)}${esc(moon.name)}`, `Day ${l.day} of a ${l.length}-day month, ${Math.round(moon.lit * 100)}% lit.`],
    ['Next festival', next ? `${esc(next.name)} ${han(next.han)}` : 'None in range', next ? `${dateWords(next.day)}, ${inDays(next.inDays)}.` : ''],
    ['This year', `${esc(l.cycle.element)} ${esc(l.cycle.animal)}`, `${han(l.cycle.han)} ${esc(l.cycle.pinyin)}. From ${dateWords(year.newYear)} to ${dateWords(year.lastDay)}, ${year.days} days${year.leapMonth ? `, with a leap ${ordinal(year.leapMonth)} month` : ''}.`],
    ['New Year', toNewYear ? dateWords(toNewYear.newYear) : 'Beyond 2100', toNewYear ? `Year of the ${esc(toNewYear.cycle.animal)} ${han(toNewYear.cycle.han)}, ${inDays(daysBetween(day, toNewYear.newYear))}.` : ''],
    ['The day’s name', `${han(dc.han)} ${esc(dc.pinyin)}`, `${esc(dc.element)} ${esc(dc.animal)} day, number ${dc.index + 1} in the count of sixty.`],
  ];
  $('#d-facts').innerHTML = facts.map(([k, v, s]) => `<div><dt>${k}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`).join('');
  $('#d-pick').value = iso(day);
  document.title = `${l.monthName}, day ${l.day} (${l.monthHan}${l.dayHan}) | Chinese Calendar`;
}
function renderMonth() {
  $('#m-title').textContent = `${MONTHS[shownMonth.m - 1]} ${shownMonth.y}`;
  const named = [];   // the month's named days, listed under the grid on a phone, where a cell has no room for a name
  const cells = monthGrid(shownMonth.y, shownMonth.m).map(c => {
    if (c.y < FIRST_YEAR || c.y > LAST_YEAR) return '<button type="button" class="out" disabled></button>';
    const l = lunarDate(c), fest = festivalOn(c, l), term = termOn(c);
    // "Month 12" is too long for a phone's cell, so a phone reads "M12".
    const lunar = l.day === 1 ? (script === 'han' ? esc(l.monthHan) : `<span class="not-phone">${l.leap ? 'Leap ' : ''}Month ${l.month}</span><span class="only-phone">${l.leap ? 'L' : 'M'}${l.month}</span>`) : (script === 'han' ? esc(l.dayHan) : String(l.day));
    if (c.m === shownMonth.m) {
      const what = [fest && [`${fest.name} ${fest.han}`, true], term && [`${term.name} ${term.han} begins`, false], l.day === 1 && !fest && [`${l.monthName} ${l.monthHan} begins`, true]].filter(Boolean);
      if (what.length) named.push({ day: c, what });
    }
    const mark = fest ? `<span class="m red">${script === 'han' ? esc(fest.han) : esc(fest.name)}</span>` : term ? `<span class="m">${script === 'han' ? esc(term.han) : esc(term.name)}</span>` : '';
    const label = `${WEEKDAYS[weekday(c)]} ${dateWords(c)}: ${l.monthName}, day ${l.day}${fest ? `, ${fest.name}` : ''}${term ? `, ${term.name} begins` : ''}`;
    return `<button type="button" data-d="${iso(c)}" class="${c.m !== shownMonth.m ? 'out ' : ''}${same(c, today) ? 'today' : ''}" aria-pressed="${same(c, day)}" aria-label="${esc(label)}"><span class="g">${c.d}</span><span class="l${l.day === 1 ? ' first' : ''}${script === 'han' ? ' han' : ''}">${lunar}</span>${mark}</button>`;
  }).join('');
  $('#m-grid').innerHTML = WEEKDAYS.map(w => `<div class="dow" aria-hidden="true">${w.slice(0, 3)}</div>`).join('') + cells;
  $('#m-list').innerHTML = named.map(n => `<li><button type="button" data-d="${iso(n.day)}"><b>${WEEKDAYS[weekday(n.day)].slice(0, 3)} ${n.day.d}</b><span>${n.what.map(([text, red]) => `<span class="tri"><i${red ? ' class="red"' : ''}></i>${esc(text)}</span>`).join('')}</span></button></li>`).join('') || '<li class="none">No festival or solar term this month.</li>';
  $$('[data-script]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.script === script)));
}
function go(next, { keepMonth = false } = {}) {
  day = clamp(next);
  if (!keepMonth) shownMonth = { y: day.y, m: day.m };
  history.replaceState(null, '', same(day, today) ? location.pathname : `${location.pathname}?d=${iso(day)}`);
  renderDay(); renderMonth();
}
const shiftMonth = n => { const t = new Date(Date.UTC(shownMonth.y, shownMonth.m - 1 + n, 1)); if (t.getUTCFullYear() < FIRST_YEAR || t.getUTCFullYear() > LAST_YEAR) return; shownMonth = { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 }; renderMonth(); };

$('#d-prev').addEventListener('click', () => go(addDays(day, -1)));
$('#d-next').addEventListener('click', () => go(addDays(day, 1)));
$('#d-today').addEventListener('click', () => go(today));
$('#d-pick').addEventListener('change', e => { const d = fromISO(e.target.value); if (d) go(d); });
$('#m-prev').addEventListener('click', () => shiftMonth(-1));
$('#m-next').addEventListener('click', () => shiftMonth(1));
const pickDay = e => { const b = e.target.closest('button[data-d]'); if (b) { go(fromISO(b.dataset.d), { keepMonth: true }); $('.day-hero').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } };
$('#m-grid').addEventListener('click', pickDay); $('#m-list').addEventListener('click', pickDay);
// On a phone, a sideways swipe turns the month, and on the day's own words it turns the day.
onSwipe($('#m-grid'), n => shiftMonth(n)); onSwipe($('.day-hero'), n => go(addDays(day, n)));
document.addEventListener('click', e => { const b = e.target.closest('[data-script]'); if (!b) return; script = b.dataset.script; try { localStorage.setItem('cc:script', script); } catch { /* not kept */ } renderMonth(); });

renderDay(); renderMonth();
