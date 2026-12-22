// calendar-rings.js — eight calendars laid over the same days, as rings.
// Civil dates only (they change at midnight); the page says which of them
// really begin at sunset.
import { chineseDate, MONTHS } from './chinese-calendar.js';
import { gregorianToJulian } from './calendar.js';
import { signOf, skyPosition, SIGN_GLYPHS, SIGNS } from './astro.js';
import { moonPhase } from './sky-facts.js';
const DAY = 864e5;
export const RINGS = [
  { id: 'gregory', name: 'Gregorian', hue: '#f5ab2e', starts: 'midnight', page: 'pages/calendars/western.html', line: 'The civil calendar, reformed in 1582.' },
  { id: 'julian', name: 'Julian', hue: '#e8622f', starts: 'midnight', page: 'pages/calendars/western.html', line: 'What Lilly dated his charts by. Thirteen days behind now, ten in his day.' },
  { id: 'hebrew', name: 'Hebrew', hue: '#2a6db9', starts: 'sunset', page: 'pages/calendars/hebrew.html', line: 'Moon months, with a thirteenth added in seven years out of nineteen.' },
  { id: 'islamic-civil', name: 'Islamic', hue: '#1f908e', starts: 'sunset', page: 'pages/calendars.html', line: 'Twelve Moon months and no correction, so it walks back through the seasons. By the arithmetic tables, not a sighting.' },
  { id: 'persian', name: 'Persian', hue: '#b83a74', starts: 'midnight', page: 'pages/calendars.html', line: 'Starts at the spring equinox.' },
  { id: 'indian', name: 'Indian national', hue: '#a8bd3c', starts: 'midnight', page: 'pages/calendars/vedic.html', line: 'The civil Śaka calendar of 1957. Regional calendars differ.' },
  { id: 'coptic', name: 'Coptic', hue: '#7f4a9f', starts: 'sunset', page: 'pages/calendars/egyptian.html', line: 'Twelve months of thirty days and a little month of five or six, as in ancient Egypt.' },
  { id: 'chinese', name: 'Chinese', hue: '#dc3b2f', starts: 'midnight', page: 'pages/calendars/chinese.html', line: 'Moon months tied to the Sun by the winter solstice.' },
];
const F = {};
const fmt = id => F[id] ??= new Intl.DateTimeFormat('en', { calendar: id, timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
const GM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HAN = { 'First Month': '1st month', 'Second Month': '2nd month', 'Third Month': '3rd month', 'Fourth Month': '4th month', 'Fifth Month': '5th month', 'Sixth Month': '6th month', 'Seventh Month': '7th month', 'Eighth Month': '8th month', 'Ninth Month': '9th month', 'Tenth Month': '10th month', 'Eleventh Month': '11th month', 'Twelfth Month': '12th month' };
export function ringDate(id, d) { // d: any instant inside the UTC day
  if (id === 'gregory') return { day: d.getUTCDate(), month: GM[d.getUTCMonth()], year: String(d.getUTCFullYear()), first: d.getUTCMonth() === 0 };
  if (id === 'julian') { const j = gregorianToJulian(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); return { day: j.d, month: GM[j.m - 1], year: String(j.y), first: j.m === 1 }; }
  if (id === 'chinese') { const q = chineseDate({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }); return { day: q.day, month: HAN[MONTHS[q.month - 1]] + (q.leap ? ', again' : ''), year: String(q.relatedYear), first: false }; }
  const p = {}; for (const x of fmt(id).formatToParts(d)) p[x.type] = x.value; const leap = /bis$/.test(p.month || ''), base = (p.month || '').replace(/bis$/, '');
  return { day: +p.day, month: (HAN[base] || base) + (leap ? ', again' : ''), year: p.year || p.relatedYear || '', first: false };
}
export const ringSupported = id => id === 'gregory' || id === 'julian' || id === 'chinese' || new Intl.DateTimeFormat('en', { calendar: id }).resolvedOptions().calendar === id;
export const noon = d => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12));
// 365 days centred on a day: for each ring its months as spans of day offsets
export function ringSpans(centre, half = 182) {
  const c = +noon(centre), rings = RINGS.filter(r => ringSupported(r.id)).map(r => { const spans = []; let last = null; for (let i = -half; i <= half; i++) { const q = ringDate(r.id, new Date(c + i * DAY)), k = q.month + q.year; if (k !== last) { const prev = spans[spans.length - 1]; if (prev) prev.to = i; spans.push({ from: i, to: half + 1, month: q.month, year: q.year, newYear: !!prev && prev.year !== q.year }); last = k; } } return { ...r, spans }; });
  const sun = [], moon = []; let ls = -1; for (let i = -half; i <= half; i++) { const d = new Date(c + i * DAY), s = signOf(skyPosition('Sun', d).lon).index; if (s !== ls) { if (sun.length) sun[sun.length - 1].to = i; sun.push({ from: i, to: half + 1, sign: s, glyph: SIGN_GLYPHS[s], name: SIGNS[s] }); ls = s; } moon.push({ i, phase: moonPhase(d) }); }
  return { centre: new Date(c), half, rings, sun, moon };
}
