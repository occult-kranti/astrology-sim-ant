// today.js — the Today page: one day read in full at one place, and the month around it.
import { $, esc, icon, onSwipe, todayIn, fromISO, iso, addDays, monthGrid, weekday, WEEKDAYS, MONTHS } from '../_kit/kit.js';
import { panchang, dayMark, civilDay, FIRST_YEAR, LAST_YEAR } from './engine.js';
import { mount, getPlace, placeChooser, clock, when, span, deva, dateWords, dateShort, moonSVG, moonName } from './site.js';

mount('index.html');

let place = getPlace(), today = todayIn(place.timeZone);
const same = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;
const clamp = day => day.y < FIRST_YEAR ? { y: FIRST_YEAR, m: 1, d: 1 } : day.y > LAST_YEAR ? { y: LAST_YEAR, m: 12, d: 31 } : day;
let day = clamp(fromISO(new URLSearchParams(location.search).get('d')) || today), shownMonth = { y: day.y, m: day.m };

$('#d-prev').innerHTML = icon('left'); $('#d-next').innerHTML = icon('right'); $('#m-prev').innerHTML = icon('left'); $('#m-next').innerHTML = icon('right');

const fact = ([k, v, s]) => `<div><dt>${k}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`;
/** "until 5:53 PM, then Krishna Dwadashi" for whichever part of the day is being said. */
function untilThen(list, name = x => x.label || x.name) {
  const tz = place.timeZone, [first, ...rest] = list;
  let text = `Until ${when(first.end, tz, day)}`;
  if (rest.length) text += `, then ${rest.map((x, i) => i < rest.length - 1 ? `${esc(name(x))} until ${when(x.end, tz, day)}` : esc(name(x))).join(', then ')}`;
  return `${text}.`;
}

function renderDay() {
  const p = panchang(day, place), tz = place.timeZone;
  const dateLine = `${esc(WEEKDAYS[weekday(day)])}, ${esc(dateWords(day))}${same(day, today) ? ' <span class="tag">today</span>' : ''}`;
  $('#d-pick').value = iso(day);
  if (p.noSunrise) {
    $('#d-date').innerHTML = dateLine; $('#d-title').textContent = 'No sunrise here today'; $('#d-deva').textContent = ''; $('#d-moon').innerHTML = '';
    $('#d-line').textContent = `The Indian day is counted from sunrise, and at ${place.name} the Sun does not rise and set on this date. Choose another place or another day.`;
    $('#d-body').hidden = true; document.title = 'No sunrise on this day | Indian Calendar'; return;
  }
  $('#d-body').hidden = false;
  const t = p.tithi, north = p.purnimanta !== p.month.label;
  $('#d-date').innerHTML = dateLine;
  $('#d-title').textContent = t.label;
  $('#d-deva').textContent = `${t.labelDeva} · ${p.month.adhika ? 'अधिक ' : ''}${p.month.deva}`;
  $('#d-line').innerHTML = `${t.number === 15 ? (t.bright ? 'The full moon' : 'The new moon') : `Day ${t.number} of the ${t.half}`} in ${esc(p.month.label)}${north ? ` (${esc(p.purnimanta)} by the northern count)` : ''}, at sunrise in ${esc(place.name)}. It lasts until ${when(t.end, tz, day)}${p.tithis[1] ? `, then ${esc(p.tithis[1].label)}` : ''}.`;
  $('#d-moon').innerHTML = moonSVG(p.moon.phase, 120);

  const nak = p.nakshatras[0], kar = p.karanas;
  $('#d-five').innerHTML = [
    ['Weekday · Vara', `${esc(p.vara.name)} ${deva(p.vara.deva)}`, `${esc(WEEKDAYS[p.weekday])}, the day of ${p.vara.ruler === 'Sun' || p.vara.ruler === 'Moon' ? 'the ' : ''}${esc(p.vara.ruler)}. It runs from sunrise, ${clock(p.sunrise, tz)}, to the next sunrise.`],
    ['Tithi', `${esc(t.label)} ${deva(t.labelDeva)}`, untilThen(p.tithis)],
    ['Nakshatra', `${esc(nak.name)} ${deva(nak.deva)}`, `The Moon’s star, quarter ${p.pada} at sunrise. ${untilThen(p.nakshatras)}`],
    ['Yoga', esc(p.yogas[0].name), untilThen(p.yogas)],
    ['Karana', esc(kar[0].name), untilThen(kar.slice(0, 3))],
  ].map(fact).join('');

  const entersToday = same(civilDay(p.sun.leaves, tz), day);
  $('#d-sky').innerHTML = [
    ['Sunrise and sunset', `${clock(p.sunrise, tz)} · ${clock(p.sunset, tz)}`, `${span(p.dayLength)} of daylight.`],
    ['Moonrise and moonset', `${p.moonrise ? clock(p.moonrise, tz) : 'No rise'} · ${p.moonset ? clock(p.moonset, tz) : 'No set'}`, !p.moonrise || !p.moonset ? 'The Moon does not both rise and set within this date here.' : ''],
    ['Moon', `${moonSVG(p.moon.phase)}${esc(moonName(p.moon.phase))}`, `${Math.round(p.moon.lit * 100)}% lit. In ${esc(p.moon.name)} (${esc(p.moon.english)}) until ${when(p.moon.leaves, tz, day)}.`],
    ['Sun', `${esc(p.sun.name)} ${deva(p.sun.deva)}`, entersToday ? `${esc(p.sun.english)} until ${clock(p.sun.leaves, tz)}, then ${esc(p.sun.next.name)}: today is ${esc(p.sun.next.name)} Sankranti.` : `${esc(p.sun.english)} among the stars. Enters ${esc(p.sun.next.name)} on ${dateShort(civilDay(p.sun.leaves, tz))}.`],
  ].map(fact).join('');

  const len = p.sunset - p.sunrise, pct = d => `${Math.max(0, Math.min(100, (d - p.sunrise) / len * 100)).toFixed(2)}%`;
  const piece = (cls, w) => `<i class="${cls}" style="left:${pct(w.start)};width:${((w.end - w.start) / len * 100).toFixed(2)}%"></i>`;
  const now = new Date(), showNow = same(day, today) && now > p.sunrise && now < p.sunset;
  const rows = [
    ['rahu', 'Rahu kalam', p.rahu, 'Avoided for starting anything new'],
    ['yama', 'Yamaganda', p.yamaganda, 'Avoided for new work'],
    ['gulika', 'Gulika kalam', p.gulika, 'Avoided for some rites'],
    ['abhijit', 'Abhijit muhurta', p.abhijit, p.weekday === 3 ? 'The favoured midday stretch, though many set it aside on a Wednesday' : 'The favoured stretch around midday'],
  ];
  $('#d-hours').innerHTML = `<div class="hours-bar" role="img" aria-label="Daylight from ${clock(p.sunrise, tz)} to ${clock(p.sunset, tz)}. ${rows.map(([, n, w]) => `${n} ${clock(w.start, tz)} to ${clock(w.end, tz)}`).join('. ')}.">
      ${[1, 2, 3, 4, 5, 6, 7].map(n => `<i class="tick" style="left:${n * 12.5}%"></i>`).join('')}${piece('rahu', p.rahu)}${piece('yama', p.yamaganda)}${piece('gulika', p.gulika)}${piece('abhijit', p.abhijit)}${showNow ? `<i class="now" style="left:${pct(now)}"></i>` : ''}
    </div>
    <div class="hours-ends" aria-hidden="true"><span>Sunrise ${clock(p.sunrise, tz)}</span><span>Sunset ${clock(p.sunset, tz)}</span></div>
    <ul class="hours-list">${rows.map(([cls, n, w, why]) => `<li><i class="key ${cls}" aria-hidden="true"></i><span><b>${n}</b> ${clock(w.start, tz)} to ${clock(w.end, tz)}</span><small>${why}</small></li>`).join('')}</ul>`;

  $('#d-cal').innerHTML = [
    ['Lunar month', `${esc(p.month.label)} ${deva((p.month.adhika ? 'अधिक ' : '') + p.month.deva)}`, `${p.month.adhika ? 'An extra month: the Sun enters no sign during it. ' : p.month.nija ? 'The regular month, after the extra one of the same name. ' : ''}${esc(t.paksha)} paksha, the ${t.half}. New moon to new moon, ${dateShort(civilDay(p.month.start, tz))} to ${dateShort(civilDay(p.month.end, tz))}.${north ? ` In the north, where months run full moon to full moon, this is ${esc(p.purnimanta)}.` : ''}`],
    ['Year', `Shaka ${p.years.shaka} · Vikram ${p.years.vikram}`, `${esc(p.years.samvatsara)} in the cycle of sixty years, by the southern count.`],
    ['Civil calendar', `${p.national.day} ${esc(p.national.monthName)} ${p.national.year}`, 'India’s national calendar, fixed to the seasons.'],
    ['Season', `${esc(p.season.ritu)}, ${esc(p.season.english)}`, `${esc(p.season.ayana)}, ${esc(p.season.heading)}.`],
  ].map(fact).join('');
  document.title = `${t.label}, ${dateShort(day)} ${day.y} in ${place.name} | Indian Calendar`;
}

function renderMonth() {
  $('#m-title').textContent = `${MONTHS[shownMonth.m - 1]} ${shownMonth.y}`;
  const named = [];   // the month's named days, listed under the grid on a phone, where a cell has no room for a name
  const cells = monthGrid(shownMonth.y, shownMonth.m).map(c => {
    if (c.y < FIRST_YEAR || c.y > LAST_YEAR) return '<button type="button" class="out" disabled></button>';
    const k = dayMark(c, place);
    if (k.noSunrise) return `<button type="button" data-d="${iso(c)}" class="${c.m !== shownMonth.m ? 'out' : ''}" aria-label="${esc(`${WEEKDAYS[weekday(c)]} ${dateWords(c)}: no sunrise`)}"><span class="g">${c.d}</span></button>`;
    const t = k.tithi, short = t.number === 15 ? (t.bright ? 'Full' : 'New') : `${t.bright ? 'S' : 'K'} ${t.number}`;
    const marks = [...(k.monthStart ? [{ text: k.monthStart.label, red: true }] : []), ...k.marks.filter(m => m.kind !== 'full' && m.kind !== 'new').map(m => ({ text: m.text, red: m.kind === 'sankranti' }))];
    const label = `${WEEKDAYS[weekday(c)]} ${dateWords(c)}: ${t.label}, ${k.nakshatra.name}${k.monthStart ? `, ${k.monthStart.label} begins` : ''}${k.marks.filter(m => m.kind === 'sankranti').map(m => `, ${m.text}`).join('')}`;
    if (c.m === shownMonth.m) {
      const what = [...(k.monthStart ? [[`${k.monthStart.label} begins`, true]] : []), ...k.marks.map(m => [m.kind === 'full' ? 'Purnima, the full moon' : m.kind === 'new' ? 'Amavasya, the new moon' : m.text, m.kind === 'sankranti'])];
      if (what.length) named.push({ day: c, what });
    }
    return `<button type="button" data-d="${iso(c)}" class="${c.m !== shownMonth.m ? 'out ' : ''}${same(c, today) ? 'today' : ''}" aria-pressed="${same(c, day)}" aria-label="${esc(label)}"><span class="g">${c.d}</span><span class="l${t.number === 15 ? ' first' : ''}">${short}</span>${marks.map(m => `<span class="m${m.red ? ' red' : ''}">${esc(m.text)}</span>`).join('')}</button>`;
  }).join('');
  $('#m-grid').innerHTML = WEEKDAYS.map(w => `<div class="dow" aria-hidden="true">${w.slice(0, 3)}</div>`).join('') + cells;
  $('#m-list').innerHTML = named.map(n => `<li><button type="button" data-d="${iso(n.day)}"><b>${WEEKDAYS[weekday(n.day)].slice(0, 3)} ${n.day.d}</b><span>${n.what.map(([text, red]) => `<span class="tri"><i${red ? ' class="red"' : ''}></i>${esc(text)}</span>`).join('')}</span></button></li>`).join('') || '<li class="none">No named day this month.</li>';
}
function go(next, { keepMonth = false } = {}) {
  day = clamp(next);
  if (!keepMonth) shownMonth = { y: day.y, m: day.m };
  history.replaceState(null, '', same(day, today) ? location.pathname : `${location.pathname}?d=${iso(day)}`);
  renderDay(); renderMonth();
}
const shiftMonth = n => { const t = new Date(Date.UTC(shownMonth.y, shownMonth.m - 1 + n, 1)); if (t.getUTCFullYear() < FIRST_YEAR || t.getUTCFullYear() > LAST_YEAR) return; shownMonth = { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 }; renderMonth(); };

placeChooser($('#place'), place, next => { const wasToday = same(day, today); place = next; today = todayIn(place.timeZone); if (wasToday) day = today; renderDay(); renderMonth(); });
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

renderDay(); renderMonth();
