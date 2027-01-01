// engine.js — what the Chinese Calendar site works out. PURE: no page, no clock.
// The lunisolar date itself is the Workbench's (core/chinese-calendar.js, the rules
// of GB/T 33661-2017: days by Beijing midnight, months by the new Moon, the month
// with the winter solstice is the eleventh). This file adds what a wall calendar
// shows around that date: names in characters, the year's animal, the 24 solar
// terms, the day's stem and branch, and the festivals that follow from the date.
// A civil day is { y, m, d } throughout.
import { chineseDate, chineseNewYear } from '../../assets/js/core/chinese-calendar.js';
import * as Astronomy from '../../assets/js/lib/astronomy.js';

export const FIRST_YEAR = 1901, LAST_YEAR = 2100;
const DAY = 864e5;
const dayNo = ({ y, m, d }) => Math.round(Date.UTC(y, m - 1, d) / DAY);
const civilOf = n => { const t = new Date(n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
const inBeijing = date => civilOf(Math.floor((date.getTime() + 8 * 36e5) / DAY));

// ---- names
export const STEMS = [['jiǎ', '甲', 'Wood'], ['yǐ', '乙', 'Wood'], ['bǐng', '丙', 'Fire'], ['dīng', '丁', 'Fire'], ['wù', '戊', 'Earth'], ['jǐ', '己', 'Earth'], ['gēng', '庚', 'Metal'], ['xīn', '辛', 'Metal'], ['rén', '壬', 'Water'], ['guǐ', '癸', 'Water']];
export const BRANCHES = [['zǐ', '子', 'Rat'], ['chǒu', '丑', 'Ox'], ['yín', '寅', 'Tiger'], ['mǎo', '卯', 'Rabbit'], ['chén', '辰', 'Dragon'], ['sì', '巳', 'Snake'], ['wǔ', '午', 'Horse'], ['wèi', '未', 'Goat'], ['shēn', '申', 'Monkey'], ['yǒu', '酉', 'Rooster'], ['xū', '戌', 'Dog'], ['hài', '亥', 'Pig']];
const MONTH_EN = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
const MONTH_HAN = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const DIGIT = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
export const dayHan = d => d <= 10 ? `初${DIGIT[d]}` : d < 20 ? `十${DIGIT[d - 10]}` : d === 20 ? '二十' : d < 30 ? `廿${DIGIT[d - 20]}` : '三十';
export const monthName = (month, leap) => `${leap ? 'Leap ' : ''}${MONTH_EN[month - 1]} Month`;
export const monthHan = (month, leap) => `${leap ? '闰' : ''}${MONTH_HAN[month - 1]}`;

/** One place in the cycle of sixty: 0 is jiǎ-zǐ. */
export function sexagenary(index) {
  const i = ((index % 60) + 60) % 60, s = STEMS[i % 10], b = BRANCHES[i % 12];
  return { index: i, han: s[1] + b[1], pinyin: `${s[0]}-${b[0]}`, element: s[2], animal: b[2], polarity: i % 2 ? 'yin' : 'yang' };
}
/** The stem and branch of a Chinese year, named by the Gregorian year most of it falls in. 1984 is jiǎ-zǐ. */
export const yearCycle = y => sexagenary(y - 1984);
/** The stem and branch of a day: an unbroken count of sixty. 1 January 2000 is wù-wǔ, 10 February 2024 jiǎ-chén. */
export const dayCycle = civil => sexagenary(dayNo(civil) + 2440588 + 49);

// ---- the date
const inRange = y => Number.isInteger(y) && y >= FIRST_YEAR && y <= LAST_YEAR;
/** The Chinese date of a civil day, with its names. */
export function lunarDate(civil) {
  if (!inRange(civil.y)) throw new RangeError(`Dates from ${FIRST_YEAR} to ${LAST_YEAR} only.`);
  const c = chineseDate(civil), cycle = yearCycle(c.relatedYear);
  return { ...c, monthName: monthName(c.month, c.leap), monthHan: monthHan(c.month, c.leap), dayHan: dayHan(c.day), big: c.length === 30, cycle,
    han: `${cycle.han}年${monthHan(c.month, c.leap)}${dayHan(c.day)}` };
}
const years = new Map();
/** A whole Chinese year: its New Year's Day, its twelve or thirteen months and its length. */
export function lunarYear(y) {
  if (!inRange(y)) throw new RangeError(`Years from ${FIRST_YEAR} to ${LAST_YEAR} only.`);
  if (years.has(y)) return years.get(y);
  const first = dayNo(civilOf(Math.round(chineseNewYear(y).getTime() / DAY))), months = [];
  for (let n = first; ;) {
    const c = chineseDate(civilOf(n));
    if (c.relatedYear !== y) break;
    months.push({ month: c.month, leap: c.leap, name: monthName(c.month, c.leap), han: monthHan(c.month, c.leap), start: civilOf(n), length: c.length });
    n += c.length;
  }
  const days = months.reduce((sum, q) => sum + q.length, 0), leap = months.find(q => q.leap) || null;
  const out = { year: y, cycle: yearCycle(y), newYear: civilOf(first), lastDay: civilOf(first + days - 1), days, months, leapMonth: leap ? leap.month : null };
  years.set(y, out);
  return out;
}
/** The civil day of a Chinese date, or null when that year has no such month or day. */
export function toCivil(y, month, leap, day) {
  const q = lunarYear(y).months.find(z => z.month === month && z.leap === !!leap);
  if (!q || !Number.isInteger(day) || day < 1 || day > q.length) return null;
  return civilOf(dayNo(q.start) + day - 1);
}

// ---- the 24 solar terms: the Sun at each 15 degrees, dated by Beijing's clock
const TERM = [['Minor Cold', '小寒', 285], ['Major Cold', '大寒', 300], ['Start of Spring', '立春', 315], ['Rain Water', '雨水', 330], ['Awakening of Insects', '惊蛰', 345], ['Spring Equinox', '春分', 0],
  ['Pure Brightness', '清明', 15], ['Grain Rain', '谷雨', 30], ['Start of Summer', '立夏', 45], ['Grain Buds', '小满', 60], ['Grain in Ear', '芒种', 75], ['Summer Solstice', '夏至', 90],
  ['Minor Heat', '小暑', 105], ['Major Heat', '大暑', 120], ['Start of Autumn', '立秋', 135], ['End of Heat', '处暑', 150], ['White Dew', '白露', 165], ['Autumn Equinox', '秋分', 180],
  ['Cold Dew', '寒露', 195], ['Frost’s Descent', '霜降', 210], ['Start of Winter', '立冬', 225], ['Minor Snow', '小雪', 240], ['Major Snow', '大雪', 255], ['Winter Solstice', '冬至', 270]];
const terms = new Map();
/** The 24 terms whose Beijing date falls in a Gregorian year, in order from Minor Cold. */
export function solarTerms(y) {
  if (terms.has(y)) return terms.get(y);
  let from = new Date(Date.UTC(y - 1, 11, 28));
  const list = TERM.map(([name, han, longitude], i) => {
    const found = Astronomy.SearchSunLongitude(longitude, from, 40);
    if (!found) throw new RangeError('A solar term could not be found.');
    from = new Date(found.date.getTime() + DAY);
    return { index: i, name, han, longitude, instant: found.date, day: inBeijing(found.date), principal: i % 2 === 1 };
  });
  terms.set(y, list);
  return list;
}
/** The term that begins on a civil day (Beijing date), or null. */
export const termOn = civil => solarTerms(civil.y).find(t => t.day.m === civil.m && t.day.d === civil.d) || null;
/** The term a day lies in, and the one that comes next. */
export function termAround(civil) {
  const n = dayNo(civil), all = [...solarTerms(civil.y - 1), ...solarTerms(civil.y), ...solarTerms(civil.y + 1)];
  const next = all.findIndex(t => dayNo(t.day) > n);
  return { current: all[next - 1], next: all[next], daysToNext: dayNo(all[next].day) - n };
}

// ---- festivals that follow from the date itself
const FIXED = [[1, 1, 'Spring Festival', '春节', 'Chinese New Year'], [1, 15, 'Lantern Festival', '元宵节', 'The first full moon of the year'], [5, 5, 'Dragon Boat Festival', '端午节', 'Fifth day of the fifth month'],
  [7, 7, 'Qixi', '七夕', 'The night of sevens'], [7, 15, 'Ghost Festival', '中元节', 'The full moon of the seventh month'], [8, 15, 'Mid-Autumn Festival', '中秋节', 'The full moon of the eighth month'],
  [9, 9, 'Double Ninth', '重阳节', 'Ninth day of the ninth month'], [12, 8, 'Laba Festival', '腊八节', 'Eighth day of the twelfth month']];
/** The festival kept on a civil day, or null. A leap month repeats no festival. */
export function festivalOn(civil, lunar = lunarDate(civil)) {
  if (!lunar.leap) {
    const f = FIXED.find(([m, d]) => m === lunar.month && d === lunar.day);
    if (f) return { name: f[2], han: f[3], why: f[4] };
    if (lunar.month === 12 && lunar.day === lunar.length) return { name: 'New Year’s Eve', han: '除夕', why: 'The last day of the twelfth month' };
  }
  const t = termOn(civil);
  if (t && t.han === '清明') return { name: 'Qingming', han: '清明节', why: 'Tomb-Sweeping Day, at the solar term Pure Brightness' };
  if (t && t.han === '冬至') return { name: 'Dongzhi', han: '冬至', why: 'The Winter Solstice festival' };
  return null;
}
/** Every festival of one Chinese year, in order, with its civil day. */
export function festivalsOfYear(y) {
  const year = lunarYear(y), out = [];
  for (const [m, d, name, han, why] of FIXED) { const day = toCivil(y, m, false, d); if (day) out.push({ name, han, why, day, lunar: `${MONTH_EN[m - 1]} Month, day ${d}` }); }
  out.push({ name: 'New Year’s Eve', han: '除夕', why: 'The last day of the twelfth month', day: year.lastDay, lunar: 'Twelfth Month, last day' });
  const first = dayNo(year.newYear), last = dayNo(year.lastDay);
  for (const gy of [y, y + 1]) for (const t of solarTerms(gy)) {
    const n = dayNo(t.day);
    if (n < first || n > last) continue;
    if (t.han === '清明') out.push({ name: 'Qingming', han: '清明节', why: 'Tomb-Sweeping Day', day: t.day, lunar: 'Solar term Pure Brightness' });
    if (t.han === '冬至') out.push({ name: 'Dongzhi', han: '冬至', why: 'The Winter Solstice festival', day: t.day, lunar: 'Solar term Winter Solstice' });
  }
  return out.sort((a, b) => dayNo(a.day) - dayNo(b.day));
}
/** The next festival on or after a civil day. */
export function nextFestival(civil) {
  const n = dayNo(civil), y = lunarDate(civil).relatedYear;
  const list = [...festivalsOfYear(y), ...(y < LAST_YEAR ? festivalsOfYear(y + 1) : [])];
  const f = list.find(x => dayNo(x.day) >= n);
  return f ? { ...f, inDays: dayNo(f.day) - n } : null;
}

// ---- the Moon as it looks at Beijing noon of a day: 0 new, 0.5 full
export function moonOn(civil) {
  const phase = Astronomy.MoonPhase(new Date(Date.UTC(civil.y, civil.m - 1, civil.d, 4)));
  const lit = (1 - Math.cos(phase * Math.PI / 180)) / 2;
  const name = phase < 6 || phase > 354 ? 'New moon' : phase < 84 ? 'Waxing crescent' : phase < 96 ? 'First quarter' : phase < 174 ? 'Waxing gibbous' : phase < 186 ? 'Full moon' : phase < 264 ? 'Waning gibbous' : phase < 276 ? 'Last quarter' : 'Waning crescent';
  return { phase, lit, name };
}
export const daysBetween = (a, b) => dayNo(b) - dayNo(a);
