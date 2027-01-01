// festivals.js — the Festivals page: the hours each festival's tithi runs, at one place, for one year.
import { $, esc, icon, todayIn, dayNumber } from '../_kit/kit.js';
import { festivals, sankrantis, civilDay, LUNAR_MONTHS, FIRST_YEAR, LAST_YEAR } from './engine.js';
import { mount, getPlace, placeChooser, moment, inDays } from './site.js';

mount('festivals.html');

let place = getPlace();
const thisYear = todayIn(place.timeZone).y;
const clamp = y => Math.max(FIRST_YEAR, Math.min(LAST_YEAR, Math.round(Number(y)) || thisYear));
let year = clamp(new URLSearchParams(location.search).get('y') || thisYear);
$('#f-prev').innerHTML = icon('left'); $('#f-next').innerHTML = icon('right');

// Festivals kept by the Sun: the sign it enters, and what the day is called.
const SOLAR = [
  { sign: 9, name: 'Makara Sankranti and Pongal', why: 'The Sun turns north: the harvest festival, Uttarayan, Lohri the evening before' },
  { sign: 0, name: 'Mesha Sankranti', why: 'The solar new year: Vaisakhi, Puthandu, Vishu, Pohela Boishakh and Bohag Bihu' },
];

function render() {
  const tz = place.timeZone, today = todayIn(tz), now = new Date();
  const count = at => { const n = dayNumber(civilDay(at, tz)) - dayNumber(today); return n; };
  $('#f-kicker').textContent = `Festivals of ${year}`;
  const item = f => {
    const north = f.tithi >= 15 ? LUNAR_MONTHS[(f.month + 1) % 12].name : null, past = f.end < now, live = f.start <= now && now < f.end;
    return `<li class="${past ? 'past' : ''}"><h3>${esc(f.name)}${live ? ' <span class="tag red">now</span>' : ''}</h3>
      <p class="win">${esc(moment(f.start, tz))} to ${esc(moment(f.end, tz))}</p>
      <p class="what muted">${esc(f.why)}.</p>
      <p class="cnt muted">${esc(f.tithiName)} of ${esc(f.lunarMonth)}${north ? `, which the north calls ${esc(north)}` : ''}${year === today.y && !live ? `. ${past ? 'Began' : 'Begins'} ${inDays(count(f.start))}` : ''}.</p></li>`;
  };
  // In the year we are in, what is still ahead comes first and what has passed folds away under it.
  const all = festivals(year, place), split = year === today.y, ahead = split ? all.filter(f => f.end >= now) : all, gone = split ? all.filter(f => f.end < now) : [];
  $('#f-list').innerHTML = ahead.map(item).join(''); $('#f-list').hidden = !ahead.length;
  $('#f-gone-list').innerHTML = gone.map(item).join(''); $('#f-gone').hidden = !gone.length; $('#f-gone').open = false;
  $('#f-gone summary').textContent = `Earlier this year (${gone.length})`;
  $('#f-none').hidden = ahead.length > 0; $('#f-ahead').hidden = year >= LAST_YEAR;
  const suns = sankrantis(year);
  $('#f-solar').innerHTML = SOLAR.map(s => { const x = suns.find(k => k.index === s.sign); return `<li class="${x.moment < now ? 'past' : ''}"><h3>${esc(s.name)}</h3><p class="win">The Sun enters ${esc(x.name)} on ${esc(moment(x.moment, tz))}</p><p class="what muted">${esc(s.why)}.</p><p class="cnt muted">Kept on that day, or the day after when the Sun enters late in the day.</p></li>`; }).join('');
  $('#f-pick').value = year;
  document.title = `Festivals of ${year}: when each tithi falls | Indian Calendar`;
  history.replaceState(null, '', year === thisYear ? location.pathname : `${location.pathname}?y=${year}`);
}
const go = y => { year = clamp(y); render(); };
placeChooser($('#place'), place, next => { place = next; render(); });
$('#f-prev').addEventListener('click', () => go(year - 1));
$('#f-next').addEventListener('click', () => go(year + 1));
$('#f-ahead').addEventListener('click', () => go(year + 1));
$('#f-form').addEventListener('submit', e => { e.preventDefault(); go($('#f-pick').value); });
render();
