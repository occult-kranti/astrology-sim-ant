// Checks for the Indian Calendar site's engine (sites/indian-calendar/engine.js).
// Run from the repository root: node scripts/tests/sites-indian.mjs
import assert from 'node:assert/strict';
import { panchang, sankrantis, lunarMonths, lunarMonthAt, festivals, nationalDate, yearsFor, dayMark, spans, tithi, karana, ayanamsa, purnimantaName, civilDay, SAMVATSARAS } from '../../sites/indian-calendar/engine.js';

let n = 0; const ok = (cond, what) => { assert.ok(cond, what); n++; };
const delhi = { lat: 28.6139, lon: 77.209, timeZone: 'Asia/Kolkata' }, newYork = { lat: 40.7128, lon: -74.006, timeZone: 'America/New_York' };
const ist = (y, m, d, h, min) => new Date(Date.UTC(y, m - 1, d, h, min) - 5.5 * 3600000);
const near = (date, want, seconds, what) => ok(Math.abs(date - want) <= seconds * 1000, `${what}: got ${date.toISOString()}, want ${want.toISOString()} within ${seconds}s`);

// Sankranti moments of 2026 for New Delhi as printed, to the minute, by almanacs built on the Swiss Ephemeris
// with Lahiri ayanamsa (vedicsense.in and panchangbodh.com, read 31 December 2026). A printed minute may be
// rounded or cut, so the moment must fall within 75 seconds of it.
const suns = sankrantis(2026), sun = name => suns.find(s => s.name === name).moment;
ok(suns.length === 12 && suns[0].name === 'Makara' && suns[11].name === 'Dhanu', 'twelve sankrantis from Makara to Dhanu');
for (const [name, ...at] of [['Makara', 1, 14, 15, 7], ['Kumbha', 2, 13, 4, 8], ['Meena', 3, 15, 1, 3], ['Mesha', 4, 14, 9, 32], ['Vrishabha', 5, 15, 6, 22], ['Karka', 7, 16, 23, 39], ['Vrishchika', 11, 16, 19, 43], ['Dhanu', 12, 16, 10, 25]])
  near(sun(name), new Date(ist(2026, ...at).getTime() + 30000), 75, `${name} Sankranti 2026`);

// Diwali 2026 as reported from Drik Panchang: Krishna Chaturdashi from 7 Nov 10:47 AM, Amavasya from 8 Nov
// 11:27 AM to 9 Nov 12:31 PM. Drik's figures sit up to about a minute and a half from this engine's.
{
  const p = panchang({ y: 2026, m: 11, d: 8 }, delhi);
  ok(p.tithis[0].label === 'Krishna Chaturdashi' && p.tithis[1].label === 'Amavasya', 'Diwali day: Chaturdashi at sunrise, then Amavasya');
  near(p.tithis[0].start, ist(2026, 11, 7, 10, 47), 120, 'Chaturdashi begins'); near(p.tithis[1].start, ist(2026, 11, 8, 11, 27), 120, 'Amavasya begins'); near(p.tithis[1].end, ist(2026, 11, 9, 12, 31), 120, 'Amavasya ends');
  ok(p.month.label === 'Ashvina' && p.purnimanta === 'Kartika', 'Ashvina by the new-moon count, Kartika by the northern count');
  ok(p.years.shaka === 1948 && p.years.vikram === 2083 && p.years.samvatsara === 'Parabhava', 'Shaka 1948, Vikram 2083');
  ok(p.vara.name === 'Ravivara' && p.karanas[0].name === 'Shakuni' && p.karanas[1].name === 'Chatushpada' && p.karanas[2].name === 'Naga', 'the fixed karanas close the month');
  near(p.rahu.end, p.sunset, 1, 'Sunday Rahu kalam is the last eighth of the day');
}
// 14 January 2026, New Delhi (astroly.in, read 31 December 2026): Krishna Ekadashi, Anuradha, Ganda at sunrise;
// sunrise 7:15 to 7:16 AM; Rahu kalam 12:30 to 1:48 PM; Abhijit 12:09 to 12:51 PM.
{
  const p = panchang({ y: 2026, m: 1, d: 14 }, delhi);
  ok(p.tithi.label === 'Krishna Ekadashi' && p.nakshatras[0].name === 'Anuradha' && p.yogas[0].name === 'Ganda' && p.vara.name === 'Budhavara', 'the day’s names');
  near(p.sunrise, ist(2026, 1, 14, 7, 15), 90, 'sunrise'); near(p.rahu.start, ist(2026, 1, 14, 12, 30), 90, 'Rahu kalam begins'); near(p.rahu.end, ist(2026, 1, 14, 13, 48), 90, 'Rahu kalam ends');
  near(p.abhijit.start, ist(2026, 1, 14, 12, 9), 90, 'Abhijit begins'); near(p.abhijit.end, ist(2026, 1, 14, 12, 51), 90, 'Abhijit ends');
  ok(p.sun.name === 'Dhanu' && p.month.label === 'Pausha' && p.purnimanta === 'Magha' && p.years.shaka === 1947 && p.years.samvatsara === 'Vishvavasu', 'before the Sun enters Makara, in Pausha, Shaka 1947');
  ok(Math.abs(p.ayanamsa - 24.2208) < 0.0005, 'Lahiri ayanamsa near 24°13′15″ in January 2026');
}
// 2026 has an extra month of Jyeshtha between the new moons of 17 May and 15 June; 2027 and 2025 have none.
{
  const months = lunarMonths(2026), extra = months.filter(m => m.adhika);
  ok(extra.length === 1 && extra[0].label === 'Adhika Jyeshtha', 'one extra month in 2026');
  const a = civilDay(extra[0].start, 'Asia/Kolkata'), b = civilDay(extra[0].end, 'Asia/Kolkata');
  ok(a.m === 5 && a.d === 17 && b.m === 6 && b.d === 15, 'Adhika Jyeshtha runs 17 May to 15 June');
  ok(months[months.indexOf(extra[0]) + 1].label === 'Jyeshtha' && months[months.indexOf(extra[0]) + 1].nija, 'the regular Jyeshtha follows');
  ok(lunarMonths(2025).every(m => !m.adhika) && lunarMonths(2027).every(m => !m.adhika), 'no extra month in 2025 or 2027');
  ok(lunarMonths(2023).some(m => m.label === 'Adhika Shravana'), 'Adhika Shravana in 2023');
  for (const y of [2024, 2026, 2031]) { const ms = lunarMonths(y); for (let i = 1; i < ms.length; i++) ok(Math.abs(ms[i].start - ms[i - 1].end) < 1000, `months of ${y} join at the new moon`); }
  ok(purnimantaName(extra[0], 20) === 'Adhika Jyeshtha' && purnimantaName(months.find(m => m.label === 'Vaishakha'), 20) === 'Jyeshtha', 'northern names around the extra month');
}
// The lunar year changes at the new moon that begins Chaitra: 19 March 2026.
{
  const before = panchang({ y: 2026, m: 3, d: 19 }, delhi), after = panchang({ y: 2026, m: 3, d: 20 }, delhi);
  ok(before.month.label === 'Phalguna' && before.years.shaka === 1947 && after.month.label === 'Chaitra' && after.years.shaka === 1948 && after.years.vikram === 2083, 'new year between 19 and 20 March 2026 at sunrise in Delhi');
  ok(before.tithis.length === 3 && before.tithis[1].label === 'Shukla Pratipada' && before.tithis[1].end < before.nextSunrise, 'a tithi that touches no sunrise is still listed');
  ok(SAMVATSARAS.length === 60 && new Set(SAMVATSARAS).size === 60, 'sixty year names');
  const y = yearsFor({ y: 2027, m: 1, d: 10 }, lunarMonthAt(new Date(Date.UTC(2027, 0, 10)))); ok(y.shaka === 1948 && y.vikram === 2083, 'January belongs to the year that began the spring before');
}
// India's civil calendar against the one built into the JavaScript engine, every day of 2024 to 2028.
{
  const fmt = new Intl.DateTimeFormat('en-u-ca-indian-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  let days = 0, bad = 0;
  for (let t = Date.UTC(2024, 0, 1); t < Date.UTC(2029, 0, 1); t += 86400000) {
    const d = new Date(t), mine = nationalDate({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }), parts = Object.fromEntries(fmt.formatToParts(d).map(p => [p.type, p.value]));
    days++; if (Number(parts.year) !== mine.year || Number(parts.month) !== mine.month || Number(parts.day) !== mine.day) bad++;
  }
  ok(days === 1827 && bad === 0, `civil calendar: ${bad} of ${days} days differ`);
  const c = nationalDate({ y: 2026, m: 3, d: 22 }); ok(c.year === 1948 && c.month === 1 && c.day === 1, '22 March 2026 is 1 Chaitra 1948');
  const l = nationalDate({ y: 2024, m: 3, d: 21 }); ok(l.year === 1946 && l.month === 1 && l.day === 1, '21 March 2024 is 1 Chaitra 1946 in a leap year');
}
// The shape of the cycles.
ok(tithi(0).label === 'Shukla Pratipada' && tithi(14).label === 'Purnima' && tithi(15).label === 'Krishna Pratipada' && tithi(29).label === 'Amavasya' && tithi(25).number === 11, 'tithi names');
ok(karana(0).name === 'Kimstughna' && karana(1).name === 'Bava' && karana(7).name === 'Vishti' && karana(8).name === 'Bava' && karana(56).name === 'Vishti' && karana(57).name === 'Shakuni' && karana(59).name === 'Naga', 'karana order');
ok(Math.abs(ayanamsa(new Date(Date.UTC(2000, 0, 1, 12))) - 23.857092) < 1e-6, 'ayanamsa at J2000');
for (const kind of ['tithi', 'nakshatra', 'yoga', 'karana']) {
  const from = new Date(Date.UTC(2026, 5, 1)), list = spans(kind, from, new Date(from.getTime() + 3 * 86400000));
  ok(list[0].start <= from && list.at(-1).end >= new Date(from.getTime() + 3 * 86400000), `${kind} spans cover the stretch`);
  for (let i = 1; i < list.length; i++) ok(Math.abs(list[i].start - list[i - 1].end) < 1 && list[i].index === (list[i - 1].index + 1) % (kind === 'tithi' ? 30 : kind === 'karana' ? 60 : 27), `${kind} spans join and count on`);
}
// Every day of a year, in two very different places: the day always has its parts, and the tithi never runs backwards.
for (const place of [delhi, newYork]) {
  let last = null;
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 86400000) {
    const d = new Date(t), k = dayMark({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }, place);
    if (last !== null) { const step = (k.tithi.index - last + 30) % 30; assert.ok(step >= 0 && step <= 2, `tithi steps by 0, 1 or 2 a day, got ${step} on ${d.toISOString().slice(0, 10)}`); }
    last = k.tithi.index;
  }
  n++;
}
ok(panchang({ y: 2026, m: 6, d: 21 }, { lat: 78.22, lon: 15.65, timeZone: 'Arctic/Longyearbyen' }).noSunrise === true, 'a place with no sunrise says so');
// Festival hours for 2026 in Delhi: every festival once, in order, each within its month.
{
  const f = festivals(2026, delhi);
  ok(f.length === 19 && f.every((x, i) => i === 0 || f[i - 1].start <= x.start) && f.every(x => x.end - x.start > 19 * 3600000 && x.end - x.start < 27 * 3600000), 'nineteen festivals, each tithi 19 to 27 hours long');
  const d = f.find(x => x.name === 'Diwali'); near(d.start, ist(2026, 11, 8, 11, 27), 120, 'Diwali tithi begins');
  const h = f.find(x => x.name === 'Holi'); ok(civilDay(h.end, 'Asia/Kolkata').m === 3 && civilDay(h.end, 'Asia/Kolkata').d === 3, 'Holi full moon tithi ends 3 March 2026');
}
console.log(`sites-indian: ${n} checks passed`);
