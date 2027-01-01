// Checks for the Chinese Calendar site's engine (sites/chinese-calendar/engine.js).
// Run from the repository root: node scripts/tests/sites-chinese.mjs
import assert from 'node:assert/strict';
import { lunarDate, lunarYear, toCivil, solarTerms, termOn, termAround, festivalOn, festivalsOfYear, nextFestival, dayCycle, yearCycle, dayHan, moonOn } from '../../sites/chinese-calendar/engine.js';

const D = s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
const S = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
let n = 0; const ok = (cond, what) => { assert.ok(cond, what); n++; };

// New Year's Day of well-known years (Hong Kong Observatory conversion tables).
for (const [y, day] of [[1970, '1970-02-06'], [1985, '1985-02-20'], [2000, '2000-02-05'], [2023, '2023-01-22'], [2024, '2024-02-10'], [2025, '2025-01-29'], [2026, '2026-02-17'], [2027, '2027-02-06'], [2028, '2028-01-26'], [2029, '2029-02-13'], [2030, '2030-02-03'], [2033, '2033-01-31'], [2034, '2034-02-19']])
  ok(S(lunarYear(y).newYear) === day, `New Year ${y} is ${day}, got ${S(lunarYear(y).newYear)}`);
// Leap months, including the hard case of 2033 (a leap eleventh month).
for (const [y, leap] of [[2020, 4], [2023, 2], [2025, 6], [2028, 5], [2031, 3], [2033, 11], [2036, 6], [2024, null], [2026, null], [2027, null]])
  ok(lunarYear(y).leapMonth === leap, `leap month of ${y} is ${leap}, got ${lunarYear(y).leapMonth}`);
ok(lunarYear(2026).months.length === 12 && lunarYear(2025).months.length === 13 && [353, 354, 355].includes(lunarYear(2026).days) && [383, 384, 385].includes(lunarYear(2025).days), 'year lengths');

// Hong Kong Observatory's yearly conversion tables (text files T2026e, T2027e and T2033e, read 31 December 2026),
// reduced to each lunar month's first day with its number, and the 24 solar term days. 2027 has a new Moon four
// minutes before Beijing midnight, and 2033 is the year with the leap eleventh month.
const HKO = {
  2026: { months: '1/19:12 2/17:1 3/19:2 4/17:3 5/17:4 6/15:5 7/14:6 8/13:7 9/11:8 10/10:9 11/9:10 12/9:11', terms: '1/5 1/20 2/4 2/18 3/5 3/20 4/5 4/20 5/5 5/21 6/5 6/21 7/7 7/23 8/7 8/23 9/7 9/23 10/8 10/23 11/7 11/22 12/7 12/22' },
  2027: { months: '1/8:12 2/6:1 3/8:2 4/7:3 5/6:4 6/5:5 7/4:6 8/2:7 9/1:8 9/30:9 10/29:10 11/28:11 12/28:12', terms: '1/5 1/20 2/4 2/19 3/6 3/21 4/5 4/20 5/6 5/21 6/6 6/21 7/7 7/23 8/8 8/23 9/8 9/23 10/8 10/23 11/7 11/22 12/7 12/22' },
  2033: { months: '1/1:12 1/31:1 3/1:2 3/31:3 4/29:4 5/28:5 6/27:6 7/26:7 8/25:8 9/23:9 10/23:10 11/22:11 12/22:11', terms: '1/5 1/20 2/3 2/18 3/5 3/20 4/4 4/20 5/5 5/21 6/5 6/21 7/7 7/22 8/7 8/23 9/7 9/23 10/8 10/23 11/7 11/22 12/7 12/21' },
};
for (const [year, table] of Object.entries(HKO)) {
  const y = +year, starts = new Map(table.months.split(' ').map(x => { const [day, month] = x.split(':'); return [day, +month]; })), termDays = new Set(table.terms.split(' '));
  let firsts = 0, termsSeen = 0;
  for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 864e5) {
    const g = new Date(t), civil = { y, m: g.getUTCMonth() + 1, d: g.getUTCDate() }, key = `${civil.m}/${civil.d}`, l = lunarDate(civil);
    assert.equal(l.day === 1, starts.has(key), `${year}-${key}: first day of a lunar month`);
    if (l.day === 1) { assert.equal(l.month, starts.get(key), `${year}-${key}: month number`); firsts++; }
    assert.equal(!!termOn(civil), termDays.has(key), `${year}-${key}: solar term day`);
    if (termOn(civil)) termsSeen++;
  }
  ok(firsts === starts.size && termsSeen === 24, `Hong Kong Observatory table of ${year}: every month start and solar term day`);
}
ok(lunarDate(D('2033-12-22')).leap && lunarDate(D('2033-12-22')).month === 11 && !lunarDate(D('2033-11-22')).leap, 'the second eleventh month of 2033 is the leap one');

// The date and its names.
const today = lunarDate(D('2026-12-31'));
ok(today.month === 11 && today.day === 23 && !today.leap && today.relatedYear === 2026 && today.han === '丙午年冬月廿三', `31 Dec 2026 is ${today.han}`);
ok(lunarDate(D('2026-02-17')).han === '丙午年正月初一' && lunarDate(D('2026-02-16')).han === '乙巳年腊月廿九', 'the turn of the year 2026');
ok(lunarDate(D('2025-07-25')).leap && lunarDate(D('2025-07-25')).monthHan === '闰六月' && lunarDate(D('2025-07-25')).day === 1, 'leap sixth month of 2025 begins 25 July');
ok(dayHan(1) === '初一' && dayHan(10) === '初十' && dayHan(11) === '十一' && dayHan(20) === '二十' && dayHan(21) === '廿一' && dayHan(30) === '三十', 'day names');
ok(yearCycle(2026).han === '丙午' && yearCycle(2026).animal === 'Horse' && yearCycle(2026).element === 'Fire' && yearCycle(1984).han === '甲子' && yearCycle(2024).animal === 'Dragon' && yearCycle(2027).han === '丁未', 'year names');
// The day count of sixty: three published anchors.
ok(dayCycle(D('2000-01-01')).han === '戊午' && dayCycle(D('2024-02-10')).han === '甲辰' && dayCycle(D('1949-10-01')).han === '甲子', 'day stems and branches');

// Round trip, every day of four years, and every month begins on day 1.
for (const y of [2025, 2026, 2027, 2033]) {
  const year = lunarYear(y);
  for (const q of year.months) for (let d = 1; d <= q.length; d++) {
    const civil = toCivil(y, q.month, q.leap, d), back = lunarDate(civil);
    assert.ok(back.relatedYear === y && back.month === q.month && back.leap === q.leap && back.day === d, `round trip ${y}-${q.month}${q.leap ? 'L' : ''}-${d}`);
  }
  n++;
}
ok(toCivil(2026, 6, true, 1) === null && toCivil(2026, 1, false, 31) === null && toCivil(2025, 6, true, 1) !== null, 'dates that do not exist');

// Solar terms of 2026, minute rows of Taiwan's Central Weather Administration (UTC+8), as used in scripts/tests/calendar-atlas.mjs.
const CWA = [['01-05', '16:23'], ['01-20', '09:45'], ['02-04', '04:02'], ['02-18', '23:52'], ['03-05', '21:59'], ['03-20', '22:46'], ['04-05', '02:40'], ['04-20', '09:39'], ['05-05', '19:49'], ['05-21', '08:37'], ['06-05', '23:48'], ['06-21', '16:24'],
  ['07-07', '09:57'], ['07-23', '03:13'], ['08-07', '19:43'], ['08-23', '10:19'], ['09-07', '22:41'], ['09-23', '08:05'], ['10-08', '14:29'], ['10-23', '17:38'], ['11-07', '17:52'], ['11-22', '15:23'], ['12-07', '10:52'], ['12-22', '04:50']];
const t26 = solarTerms(2026);
ok(t26.length === 24 && t26[0].han === '小寒' && t26[2].han === '立春' && t26[23].han === '冬至', 'order of the terms');
CWA.forEach(([day, time], i) => ok(Math.abs(t26[i].instant - new Date(`2026-${day}T${time}:00+08:00`)) <= 120000 && S(t26[i].day) === `2026-${day}`, `${t26[i].han} 2026-${day} ${time}`));
for (const y of [1901, 1950, 2000, 2027, 2100]) ok(solarTerms(y).every(t => t.day.y === y) && new Set(solarTerms(y).map(t => t.han)).size === 24, `24 terms inside ${y}`);
ok(termOn(D('2026-04-05')).han === '清明' && termOn(D('2026-04-06')) === null, 'term on a day');
const around = termAround(D('2026-12-31'));
ok(around.current.han === '冬至' && around.next.han === '小寒' && S(around.next.day) === '2027-01-05' && around.daysToNext === 5, 'term around the end of 2026');

// Festivals of 2025 and 2026.
const f = y => Object.fromEntries(festivalsOfYear(y).map(x => [x.han, S(x.day)]));
assert.deepEqual(f(2026), { 春节: '2026-02-17', 元宵节: '2026-03-03', 清明节: '2026-04-05', 端午节: '2026-06-19', 七夕: '2026-08-19', 中元节: '2026-08-27', 中秋节: '2026-09-25', 重阳节: '2026-10-18', 冬至: '2026-12-22', 腊八节: '2027-01-15', 除夕: '2027-02-05' }); n++;
assert.deepEqual(f(2025), { 春节: '2025-01-29', 元宵节: '2025-02-12', 清明节: '2025-04-04', 端午节: '2025-05-31', 七夕: '2025-08-29', 中元节: '2025-09-06', 中秋节: '2025-10-06', 重阳节: '2025-10-29', 冬至: '2025-12-21', 腊八节: '2026-01-26', 除夕: '2026-02-16' }); n++;
ok(festivalOn(D('2026-09-25')).han === '中秋节' && festivalOn(D('2027-02-05')).han === '除夕' && festivalOn(D('2026-09-26')) === null, 'festival on a day');
ok(festivalOn(D('2025-08-29')).han === '七夕' && festivalOn(D('2025-07-29')) === null, 'a leap month repeats no festival'); // leap sixth month day 5 is not Dragon Boat
const nf = nextFestival(D('2026-12-31'));
ok(nf.han === '腊八节' && nf.inDays === 15, 'next festival after 31 Dec 2026');
ok(Math.abs(moonOn(D('2026-12-24')).lit - 1) < 0.02 && moonOn(D('2026-12-09')).lit < 0.02, 'moon at full and new');
console.log(`Chinese calendar site engine: ${n} checks pass.`);
