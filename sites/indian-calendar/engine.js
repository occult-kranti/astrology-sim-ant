// engine.js — the Indian calendar, worked out from the Sun and Moon. Pure: no page, no storage.
//
// Method, in one place so the About page and the tests can say the same thing:
// - Positions are apparent and geocentric, from the site's own astronomy library.
// - Sidereal longitude = longitude from the mean equinox of date − Lahiri (Chitrapaksha) ayanamsa,
//   23.857092° at J2000 carried by the IAU 2006 precession in longitude. Nutation is taken out,
//   as the Swiss Ephemeris does for sidereal work, so a sankranti does not wobble with it.
// - The day runs from sunrise to the next sunrise at the chosen place. Sunrise is the Sun's upper
//   edge on a sea-level horizon with standard refraction.
// - Tithi = Moon − Sun in 12° steps; nakshatra = the Moon in 13°20′ steps; yoga = Sun + Moon in
//   13°20′ steps; karana = half a tithi.
// - A lunar month runs from new moon to new moon (amanta) and is named for the sign the Sun enters
//   during it. A month in which the Sun enters no sign is an extra (adhika) month.
import * as Astronomy from '../../assets/js/lib/astronomy.js';
import { NAKSHATRAS, RASHIS } from '../../assets/js/core/data/vedic-data.js';
import { OCTANT_TABLES } from '../../assets/js/core/data/muhurta-data.js';
import { startOfZonedDay } from '../../assets/js/core/time.js';

const DAY = 86400000;
const norm = x => ((x % 360) + 360) % 360;
const pad = n => String(n).padStart(2, '0');
const isoOf = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;
const ARC = 360 / 27;

export const FIRST_YEAR = 1900, LAST_YEAR = 2100;

// ---- names ---------------------------------------------------------------------------------
export const TITHI_NAMES = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
const TITHI_DEVA = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];
const NAKSHATRA_DEVA = ['अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वाफाल्गुनी', 'उत्तराफाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वाभाद्रपद', 'उत्तराभाद्रपद', 'रेवती'];
export const YOGA_NAMES = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const KARANA_MOVING = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];
export const VARAS = [['Ravivara', 'रविवार', 'Sun'], ['Somavara', 'सोमवार', 'Moon'], ['Mangalavara', 'मंगलवार', 'Mars'], ['Budhavara', 'बुधवार', 'Mercury'], ['Guruvara', 'गुरुवार', 'Jupiter'], ['Shukravara', 'शुक्रवार', 'Venus'], ['Shanivara', 'शनिवार', 'Saturn']]
  .map(([name, deva, ruler]) => ({ name, deva, ruler }));
export const LUNAR_MONTHS = [['Chaitra', 'चैत्र'], ['Vaishakha', 'वैशाख'], ['Jyeshtha', 'ज्येष्ठ'], ['Ashadha', 'आषाढ़'], ['Shravana', 'श्रावण'], ['Bhadrapada', 'भाद्रपद'], ['Ashvina', 'आश्विन'], ['Kartika', 'कार्तिक'], ['Margashirsha', 'मार्गशीर्ष'], ['Pausha', 'पौष'], ['Magha', 'माघ'], ['Phalguna', 'फाल्गुन']]
  .map(([name, deva]) => ({ name, deva }));
const RASHI_NAMES = [['Mesha', 'मेष'], ['Vrishabha', 'वृषभ'], ['Mithuna', 'मिथुन'], ['Karka', 'कर्क'], ['Simha', 'सिंह'], ['Kanya', 'कन्या'], ['Tula', 'तुला'], ['Vrishchika', 'वृश्चिक'], ['Dhanu', 'धनु'], ['Makara', 'मकर'], ['Kumbha', 'कुम्भ'], ['Meena', 'मीन']];
// The solar month that begins when the Sun enters each sign, as three regions name it.
const SOLAR_TAMIL = ['Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Aavani', 'Purattasi', 'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni'];
const SOLAR_MALAYALAM = ['Medam', 'Edavam', 'Mithunam', 'Karkidakam', 'Chingam', 'Kanni', 'Thulam', 'Vrischikam', 'Dhanu', 'Makaram', 'Kumbham', 'Meenam'];
const SOLAR_BENGALI = ['Boishakh', 'Joishtho', 'Asharh', 'Shrabon', 'Bhadro', 'Ashshin', 'Kartik', 'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro'];
export const SAMVATSARAS = ['Prabhava', 'Vibhava', 'Shukla', 'Pramoda', 'Prajapati', 'Angirasa', 'Shrimukha', 'Bhava', 'Yuva', 'Dhatri', 'Ishvara', 'Bahudhanya', 'Pramathi', 'Vikrama', 'Vrisha', 'Chitrabhanu', 'Svabhanu', 'Tarana', 'Parthiva', 'Vyaya', 'Sarvajit', 'Sarvadhari', 'Virodhi', 'Vikriti', 'Khara', 'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukha', 'Hemalamba', 'Vilamba', 'Vikari', 'Sharvari', 'Plava', 'Shubhakrit', 'Shobhakrit', 'Krodhi', 'Vishvavasu', 'Parabhava', 'Plavanga', 'Kilaka', 'Saumya', 'Sadharana', 'Virodhikrit', 'Paridhavi', 'Pramadi', 'Ananda', 'Rakshasa', 'Anala', 'Pingala', 'Kalayukta', 'Siddharthi', 'Raudra', 'Durmati', 'Dundubhi', 'Rudhirodgari', 'Raktaksha', 'Krodhana', 'Akshaya'];
const RITUS = [['Vasanta', 'spring'], ['Grishma', 'summer'], ['Varsha', 'monsoon'], ['Sharad', 'autumn'], ['Hemanta', 'early winter'], ['Shishira', 'winter']];
const SAKA_MONTHS = ['Chaitra', 'Vaisakha', 'Jyaistha', 'Asadha', 'Sravana', 'Bhadra', 'Asvina', 'Kartika', 'Agrahayana', 'Pausa', 'Magha', 'Phalguna'];

export const rashi = index => ({ index, name: RASHI_NAMES[index][0], deva: RASHI_NAMES[index][1], english: RASHIS[index].name, tamil: SOLAR_TAMIL[index], malayalam: SOLAR_MALAYALAM[index], bengali: SOLAR_BENGALI[index] });
export const nakshatra = index => ({ index, number: index + 1, name: NAKSHATRAS[index].name, deva: NAKSHATRA_DEVA[index], lord: NAKSHATRAS[index].lord });
export const yoga = index => ({ index, number: index + 1, name: YOGA_NAMES[index] });
/** A tithi by its place in the month, 0 to 29: 0 is the first of the bright half, 14 full moon, 29 new moon. */
export function tithi(index) {
  const bright = index < 15, n = index % 15;
  const name = n < 14 ? TITHI_NAMES[n] : bright ? 'Purnima' : 'Amavasya', deva = n < 14 ? TITHI_DEVA[n] : bright ? 'पूर्णिमा' : 'अमावस्या';
  return { index, number: n + 1, bright, paksha: bright ? 'Shukla' : 'Krishna', pakshaDeva: bright ? 'शुक्ल' : 'कृष्ण', half: bright ? 'bright half' : 'dark half', name, deva,
    label: n === 14 ? name : `${bright ? 'Shukla' : 'Krishna'} ${name}`, labelDeva: n === 14 ? deva : `${bright ? 'शुक्ल' : 'कृष्ण'} ${deva}` };
}
/** A karana by its place in the month, 0 to 59: seven repeat eight times, four are fixed. */
export function karana(index) {
  const name = index === 0 ? 'Kimstughna' : index >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][index - 57] : KARANA_MOVING[(index - 1) % 7];
  return { index, name, fixed: index === 0 || index >= 57 };
}

// ---- the sky --------------------------------------------------------------------------------
const centuries = date => (date.getTime() / DAY + 2440587.5 - 2451545) / 36525;
/** Lahiri ayanamsa measured from the mean equinox of date, in degrees. */
export function ayanamsa(date) { const t = centuries(date); return 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600; }
function longitude(body, date) {
  const vector = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(date), Astronomy.GeoVector(body, date, true));
  return norm(Astronomy.SphereFromVector(vector).lon);
}
const nutation = date => Astronomy.e_tilt(Astronomy.MakeTime(date)).dpsi / 3600;
export const sunTropical = date => longitude(Astronomy.Body.Sun, date);
export const moonTropical = date => longitude(Astronomy.Body.Moon, date);
export const sunSidereal = date => norm(sunTropical(date) - nutation(date) - ayanamsa(date));
export const moonSidereal = date => norm(moonTropical(date) - nutation(date) - ayanamsa(date));
export const elongation = date => norm(moonTropical(date) - sunTropical(date));
const yogaAngle = date => norm(sunTropical(date) + moonTropical(date) - 2 * (nutation(date) + ayanamsa(date)));

/** The next (or, with direction −1, the last) moment an ever-growing angle reaches a value. */
function reach(angle, target, from, rate, direction = 1) {
  const gap = direction > 0 ? norm(target - angle(from)) : -norm(angle(from) - target);
  let t = from.getTime() + gap / rate * DAY;
  for (let i = 0; i < 14; i++) {
    const miss = ((target - angle(new Date(t)) + 540) % 360) - 180;
    t += miss / rate * DAY;
    if (Math.abs(miss) < 2e-6) break;
  }
  return new Date(t);
}
const CYCLES = {
  tithi: { angle: elongation, size: 12, count: 30, rate: 12.19, make: tithi },
  nakshatra: { angle: moonSidereal, size: ARC, count: 27, rate: 13.18, make: nakshatra },
  yoga: { angle: yogaAngle, size: ARC, count: 27, rate: 14.16, make: yoga },
  karana: { angle: elongation, size: 6, count: 60, rate: 12.19, make: karana },
};
const indexAt = (cycle, date) => Math.floor(cycle.angle(date) / cycle.size) % cycle.count;
export const tithiAt = date => tithi(indexAt(CYCLES.tithi, date));
export const nakshatraAt = date => nakshatra(indexAt(CYCLES.nakshatra, date));

/** Each tithi, nakshatra, yoga or karana that touches a stretch of time, with when it begins and ends. */
export function spans(kind, from, to) {
  const cycle = CYCLES[kind], out = [];
  let index = indexAt(cycle, from), start = reach(cycle.angle, index * cycle.size, from, cycle.rate, -1);
  if (start > from) start = from;
  for (let i = 0; i < 8; i++) {
    const end = reach(cycle.angle, ((index + 1) % cycle.count) * cycle.size, new Date(Math.max(from.getTime(), start.getTime()) + 60000), cycle.rate);
    out.push({ ...cycle.make(index), start, end });
    if (end >= to) break;
    index = (index + 1) % cycle.count; start = end;
  }
  return out;
}

// ---- the day at a place ---------------------------------------------------------------------
const observer = place => new Astronomy.Observer(place.lat, place.lon, 0);
const riseSet = (body, place, direction, from, days = 1) => Astronomy.SearchRiseSet(body, observer(place), direction, from, days)?.date || null;
export function civilDay(date, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB-u-ca-gregory-nu-latn', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date).map(p => [p.type, p.value]));
  return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day) };
}
const weekdayOf = day => new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
const nextDay = day => { const t = new Date(Date.UTC(day.y, day.m - 1, day.d + 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };

/** Sunrise, sunset and the next sunrise for a civil day at a place; null where the Sun does not rise. */
export function sunDay(day, place) {
  const start = startOfZonedDay(isoOf(day), place.timeZone);
  const sunrise = riseSet(Astronomy.Body.Sun, place, 1, start);
  if (!sunrise) return null;
  const sunset = riseSet(Astronomy.Body.Sun, place, -1, sunrise), nextSunrise = sunset && riseSet(Astronomy.Body.Sun, place, 1, sunset);
  if (!sunset || !nextSunrise) return null;
  return { start, sunrise, sunset, nextSunrise };
}

/** The lunar month a moment falls in: new moon to new moon, named for the sign the Sun enters. */
export function lunarMonthAt(date) {
  const start = reach(elongation, 0, date, 12.19, -1), end = reach(elongation, 0, new Date(Math.max(date.getTime(), start.getTime()) + 60000), 12.19);
  const before = reach(elongation, 0, new Date(start.getTime() - 2 * DAY), 12.19, -1);
  const sign = at => Math.floor(sunSidereal(at) / 30) % 12;
  const s0 = sign(start), s1 = sign(end), sBefore = sign(before);
  const index = (s0 + 1) % 12, adhika = s0 === s1;
  return { index, ...LUNAR_MONTHS[index], adhika, nija: !adhika && sBefore === s0, start, end, full: reach(elongation, 180, start, 12.19),
    label: `${adhika ? 'Adhika ' : ''}${LUNAR_MONTHS[index].name}` };
}
/** The same day named the northern way, where a month runs from full moon to full moon. */
export function purnimantaName(month, tithiIndex) {
  if (tithiIndex < 15 || month.adhika) return month.label;
  return LUNAR_MONTHS[(month.index + 1) % 12].name;
}
/** The years a day belongs to. The lunar year begins with the regular month of Chaitra. */
export function yearsFor(day, month) {
  const begun = day.m >= 5 || (day.m >= 3 && month.index <= 5 && !(month.index === 0 && month.adhika));
  const shaka = day.y - (begun ? 78 : 79);
  return { shaka, vikram: day.y + (begun ? 57 : 56), kali: shaka + 3179, samvatsara: SAMVATSARAS[(((shaka + 11) % 60) + 60) % 60] };
}
/** India's civil calendar: fixed to the Gregorian year, Chaitra 1 on 22 March (21 March in a leap year). */
export function nationalDate(day) {
  const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dn = d => Math.round(Date.UTC(d.y, d.m - 1, d.d) / DAY);
  const startOf = y => ({ y, m: 3, d: leap(y) ? 21 : 22 });
  const gy = dn(day) >= dn(startOf(day.y)) ? day.y : day.y - 1;
  let rest = dn(day) - dn(startOf(gy)), month = 0;
  const lengths = [leap(gy) ? 31 : 30, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30];
  while (rest >= lengths[month]) { rest -= lengths[month]; month++; }
  return { year: gy - 78, month: month + 1, monthName: SAKA_MONTHS[month], day: rest + 1 };
}
/** The season by the Sun's true place in the sky, and whether the Sun is heading north or south. */
export function seasonAt(date) {
  const lon = sunTropical(date), i = Math.floor(norm(lon + 30) / 60) % 6;
  return { ritu: RITUS[i][0], english: RITUS[i][1], ayana: lon >= 270 || lon < 90 ? 'Uttarayana' : 'Dakshinayana', heading: lon >= 270 || lon < 90 ? 'the Sun heading north' : 'the Sun heading south' };
}

/** One day in full at one place. */
export function panchang(day, place) {
  const sun = sunDay(day, place);
  if (!sun) return { day, place, noSunrise: true };
  const { start, sunrise, sunset, nextSunrise } = sun, weekday = weekdayOf(day);
  const length = sunset - sunrise, part = length / 8, piece = n => ({ start: new Date(sunrise.getTime() + (n - 1) * part), end: new Date(sunrise.getTime() + n * part) });
  const tithis = spans('tithi', sunrise, nextSunrise), month = lunarMonthAt(sunrise), sunLon = sunSidereal(sunrise), moonLon = moonSidereal(sunrise);
  const sunSign = Math.floor(sunLon / 30) % 12, moonSign = Math.floor(moonLon / 30) % 12;
  const moonrise = riseSet(Astronomy.Body.Moon, place, 1, start), moonset = riseSet(Astronomy.Body.Moon, place, -1, start);
  const phase = elongation(sunrise);
  return {
    day, place, weekday, vara: VARAS[weekday], sunrise, sunset, nextSunrise,
    moonrise: moonrise && moonrise < new Date(start.getTime() + 25 * 3600000) && civilSame(moonrise, day, place.timeZone) ? moonrise : null,
    moonset: moonset && civilSame(moonset, day, place.timeZone) ? moonset : null,
    dayLength: length, tithi: tithis[0], tithis,
    nakshatras: spans('nakshatra', sunrise, nextSunrise).map(n => ({ ...n })), yogas: spans('yoga', sunrise, nextSunrise), karanas: spans('karana', sunrise, nextSunrise),
    pada: Math.floor((moonLon % ARC) / (ARC / 4)) + 1,
    month, purnimanta: purnimantaName(month, tithis[0].index), years: yearsFor(day, month), national: nationalDate(day), season: seasonAt(sunrise),
    sun: { ...rashi(sunSign), degrees: sunLon % 30, entered: reach(sunSidereal, sunSign * 30, sunrise, 0.9856, -1), leaves: reach(sunSidereal, ((sunSign + 1) % 12) * 30, sunrise, 0.9856), next: rashi((sunSign + 1) % 12) },
    moon: { ...rashi(moonSign), degrees: moonLon % 30, leaves: reach(moonSidereal, ((moonSign + 1) % 12) * 30, sunrise, 13.18), next: rashi((moonSign + 1) % 12), phase, lit: (1 - Math.cos(phase * Math.PI / 180)) / 2 },
    rahu: piece(OCTANT_TABLES.rahu[weekday]), yamaganda: piece(OCTANT_TABLES.yama[weekday]), gulika: piece(OCTANT_TABLES.gulika[weekday]),
    abhijit: { start: new Date(sunrise.getTime() + length * 7 / 15), end: new Date(sunrise.getTime() + length * 8 / 15) },
    ayanamsa: ayanamsa(sunrise),
  };
}
function civilSame(date, day, timeZone) { const c = civilDay(date, timeZone); return c.y === day.y && c.m === day.m && c.d === day.d; }

/** The light version of a day for a month grid: what holds at sunrise, and what to mark. */
export function dayMark(day, place) {
  const sun = sunDay(day, place);
  if (!sun) return { day, noSunrise: true };
  const t = tithiAt(sun.sunrise), n = nakshatraAt(sun.sunrise);
  const signAtStart = Math.floor(sunSidereal(sun.start) / 30) % 12, signAtEnd = Math.floor(sunSidereal(new Date(sun.start.getTime() + DAY)) / 30) % 12;
  const marks = [];
  if (t.index === 14) marks.push({ kind: 'full', text: 'Purnima' });
  else if (t.index === 29) marks.push({ kind: 'new', text: 'Amavasya' });
  else if (t.number === 11) marks.push({ kind: 'ekadashi', text: 'Ekadashi' });
  if (signAtStart !== signAtEnd) marks.push({ kind: 'sankranti', text: `${RASHI_NAMES[signAtEnd][0]} Sankranti` });
  return { day, sunrise: sun.sunrise, tithi: t, nakshatra: n, marks, monthStart: t.index === 0 ? lunarMonthAt(sun.sunrise) : null };
}

// ---- the year -------------------------------------------------------------------------------
/** The twelve days the Sun enters a sign during a Gregorian year. */
export function sankrantis(year) {
  const out = []; let at = new Date(Date.UTC(year, 0, 1));
  const first = (Math.floor(sunSidereal(at) / 30) + 1) % 12;
  for (let i = 0; i < 12; i++) {
    const sign = (first + i) % 12, moment = reach(sunSidereal, sign * 30, at, 0.9856);
    out.push({ ...rashi(sign), moment }); at = new Date(moment.getTime() + DAY);
  }
  return out;
}
/** Every lunar month that begins in a Gregorian year, with the one before it. */
export function lunarMonths(year) {
  const out = []; let at = new Date(Date.UTC(year, 0, 1) - 20 * DAY);
  for (let i = 0; i < 15; i++) {
    const month = lunarMonthAt(new Date(at.getTime() + 15 * DAY));
    if (month.start.getTime() >= Date.UTC(year + 1, 0, 1)) break;
    if (month.end.getTime() > Date.UTC(year, 0, 1)) out.push(month);
    at = month.end;
  }
  return out;
}

// Festivals kept by the Moon: the month counted from new moon, and the tithi (0 to 29).
export const FESTIVALS = [
  { name: 'Vasant Panchami', month: 10, tithi: 4, why: 'Saraswati and the first sign of spring' },
  { name: 'Maha Shivaratri', month: 10, tithi: 28, why: 'The great night of Shiva' },
  { name: 'Holi', month: 11, tithi: 14, why: 'The bonfire on the full moon, colours the morning after' },
  { name: 'Ugadi and Gudi Padwa', month: 0, tithi: 0, why: 'The lunar new year' },
  { name: 'Rama Navami', month: 0, tithi: 8, why: 'The birth of Rama' },
  { name: 'Hanuman Jayanti', month: 0, tithi: 14, why: 'The birth of Hanuman' },
  { name: 'Akshaya Tritiya', month: 1, tithi: 2, why: 'A day for beginnings' },
  { name: 'Buddha Purnima', month: 1, tithi: 14, why: 'The birth of the Buddha' },
  { name: 'Guru Purnima', month: 3, tithi: 14, why: 'Honouring teachers' },
  { name: 'Nag Panchami', month: 4, tithi: 4, why: 'Honouring serpents' },
  { name: 'Raksha Bandhan', month: 4, tithi: 14, why: 'The thread between brothers and sisters' },
  { name: 'Krishna Janmashtami', month: 4, tithi: 22, why: 'The birth of Krishna' },
  { name: 'Ganesh Chaturthi', month: 5, tithi: 3, why: 'The birth of Ganesha' },
  { name: 'Navaratri begins', month: 6, tithi: 0, why: 'Nine nights of the Goddess' },
  { name: 'Dussehra', month: 6, tithi: 9, why: 'Vijayadashami, the day of victory' },
  { name: 'Karva Chauth', month: 6, tithi: 18, why: 'A fast kept until moonrise' },
  { name: 'Dhanteras', month: 6, tithi: 27, why: 'The first day of Diwali' },
  { name: 'Diwali', month: 6, tithi: 29, why: 'The new moon of lights' },
  { name: 'Kartika Purnima', month: 7, tithi: 14, why: 'Dev Diwali and Guru Nanak Jayanti' },
];
/** Where each festival's tithi falls in a Gregorian year, and the day it holds at sunrise at a place. */
export function festivals(year, place) {
  const months = lunarMonths(year).filter(m => !m.adhika), out = [];
  for (const f of FESTIVALS) {
    for (const month of months.filter(m => m.index === f.month)) {
      const start = f.tithi === 0 ? month.start : reach(elongation, f.tithi * 12, month.start, 12.19);
      const end = reach(elongation, ((f.tithi + 1) % 30) * 12, new Date(start.getTime() + 60000), 12.19);
      if (civilDay(start, place.timeZone).y !== year && civilDay(end, place.timeZone).y !== year) continue;
      let sunriseDay = null, probe = civilDay(start, place.timeZone);
      for (let i = 0; i < 3 && !sunriseDay; i++) { const sun = sunDay(probe, place); if (sun && sun.sunrise >= start && sun.sunrise < end) sunriseDay = probe; probe = nextDay(probe); }
      out.push({ ...f, lunarMonth: month.label, tithiName: tithi(f.tithi).label, start, end, sunriseDay });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
