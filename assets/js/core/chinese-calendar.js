// chinese-calendar.js — the Chinese calendar worked out from the Sun and Moon,
// by the rules of the national standard (GB/T 33661-2017): days begin at
// midnight in Beijing, a month begins on the day of new Moon, the month that
// holds the winter solstice is the eleventh, and when thirteen months fall
// between two eleventh months the first one without a principal solar term is
// the repeat. Browsers' built-in tables slip a day when a new Moon falls close
// to midnight (2027 is one: 15:56 UTC on 6 February is 23:56 in Beijing).
import * as Astronomy from '../lib/astronomy.js';
const DAY = 864e5;
// Beijing's own mean time was used until 1929, UTC+8 since.
const zone = t => t < Date.UTC(1929, 0, 1) ? (7 * 3600 + 45 * 60 + 40) * 1000 : 8 * 36e5;
const dayNo = t => Math.floor((+t + zone(+t)) / DAY); // days since 1970 on Beijing's clock
const newMoon = from => Astronomy.SearchMoonPhase(0, new Date(from), 40).date;
const solstice = {}, sui = {};
const winter = y => solstice[y] ??= dayNo(Astronomy.Seasons(y).dec_solstice.date);
const sunTerm = n => { // number of the principal term reached by the end of Beijing day n: 0 at 0 degrees
  const guess = (n + 1) * DAY, t = guess - zone(guess); return Math.floor(Astronomy.SunPosition(new Date(t)).elon / 30); };
function monthsFrom(day) { // the month start on or before a day number
  let t = +newMoon((day + 1) * DAY - 32 * DAY), s = dayNo(t), next; while (dayNo(next = +newMoon(t + 20 * DAY)) <= day) { t = next; s = dayNo(t); } return [t, s]; }
// The run of months from the eleventh month of year y-1 to that of year y.
function suiOf(y) {
  if (sui[y]) return sui[y];
  let [t, s] = monthsFrom(winter(y - 1)); const [, end] = monthsFrom(winter(y)), starts = [s];
  while (s < end) { t = +newMoon(t + 20 * DAY); s = dayNo(t); starts.push(s); }
  const n = starts.length - 1, months = []; let num = 11, leapDone = n === 12;
  for (let i = 0; i < n; i++) { const has = sunTerm(starts[i] - 1) !== sunTerm(starts[i + 1] - 1); if (i && !leapDone && !has) { months.push({ start: starts[i], end: starts[i + 1], month: months[i - 1].month, leap: true }); leapDone = true; } else { months.push({ start: starts[i], end: starts[i + 1], month: num, leap: false }); num = num % 12 + 1; } }
  return sui[y] = months;
}
// civil: {y, m, d} of the ordinary calendar.
export function chineseDate({ y, m, d }) {
  const n = Date.UTC(y, m - 1, d) / DAY;
  for (const k of [y, y + 1]) { const months = suiOf(k), i = months.findIndex(q => n >= q.start && n < q.end); if (i < 0) continue; const q = months[i], first = months.findIndex(z => z.month === 1); const relatedYear = i >= first ? k : k - 1; return { day: n - q.start + 1, month: q.month, leap: q.leap, relatedYear, length: q.end - q.start }; }
  throw new RangeError('Chinese date outside the calculated range.');
}
export function chineseNewYear(y) { const q = suiOf(y).find(z => z.month === 1 && !z.leap); return new Date(q.start * DAY); }
const STEM = ['jia', 'yi', 'bing', 'ding', 'wu', 'ji', 'geng', 'xin', 'ren', 'gui'], BRANCH = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];
export const yearName = y => `${STEM[(y + 6) % 10]}-${BRANCH[(y + 8) % 12]}`;
export const MONTHS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'].map(s => `${s} Month`);
