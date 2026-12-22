// answers.js — small questions the search box answers by itself: "next full
// moon", "is Mercury retrograde", "sign for 14 May 1990". Every answer is
// worked out from the same ephemeris as the pages; nothing is looked up.
import * as Astronomy from '../lib/astronomy.js';
import { bodyPosition, signOf, SIGNS, castChart } from './astro.js';
import { nextPhases, bodyEvents, eventsBetween, moonPhase, moonLit, fmtDay, fmtTime } from './sky-facts.js';
import { planetaryHour } from './planetary-hours.js';

export const ASKS = ['Next full moon', 'Where is the Moon now', 'Is Mercury going backward', 'Next eclipse', 'Which planet rules this hour', 'Sign for 14 May 1990'];
const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DAY = 864e5, sign = l => signOf(l).name, the = n => n === 'Sun' || n === 'Moon' ? 'The ' + n : n;
const when = (d, now) => { const n = Math.round((new Date(d).setHours(12, 0, 0, 0) - new Date(now).setHours(12, 0, 0, 0)) / DAY); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`; };
const stamp = (d, now) => `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })}, ${fmtTime(d)}`;

export function readDate(q, now = new Date()) {
  let m = q.match(/\b(\d{4})-(\d\d?)-(\d\d?)\b/); if (m) return { y: +m[1], m: +m[2], d: +m[3], year: true };
  const mi = MONTHS.findIndex(n => new RegExp(`\\b${n.slice(0, 3)}(?:${n.slice(3)}|${n.slice(3, 4)})?\\b`).test(q)); if (mi < 0) return null;
  const rest = q.match(/\b\d+(?=st\b|nd\b|rd\b|th\b|\b)/g)?.map(Number) || [], y = rest.find(n => n > 31), d = rest.find(n => n >= 1 && n <= 31);
  return d ? { y: y || now.getFullYear(), m: mi + 1, d, year: !!y } : null;
}
// ctx: { now, place: {lat, lon, name} | null, me: a saved birth | null }
export function answer(raw, ctx = {}) {
  const q = ' ' + String(raw || '').toLowerCase().replace(/[?!.,’']/g, ' ').replace(/\s+/g, ' ').trim() + ' ', now = ctx.now || new Date(), has = (...w) => w.some(x => q.includes(x)), body = BODIES.find(b => q.includes(` ${b.toLowerCase()} `));
  if (q.trim().length < 4) return null;
  const mine = has(' my '), dt = readDate(q, now);
  if (mine && has(' sign', ' rising', ' ascendant', ' sun ', ' moon ', ' chart', ...BODIES.map(b => ` ${b.toLowerCase()} `))) {
    if (has(' chart') && !body) return null;
    if (!ctx.me) return { text: 'Add your birthday and I can tell you', sub: 'It stays in this browser', href: 'pages/my-chart.html' };
    const c = castChart(new Date(Date.parse(`${ctx.me.date}T${ctx.me.time || '12:00'}:00Z`) - ctx.me.offset * 36e5), ctx.me.lat, ctx.me.lon);
    if (has(' rising', ' ascendant')) return ctx.me.timeKnown === false ? { text: 'The rising sign needs a birth time', sub: 'Add it in My chart', href: 'pages/my-chart.html' } : { text: `${sign(c.asc)} rising`, sub: 'The sign coming up in the east when you were born', href: 'pages/my-chart.html', body: 'Sun', lon: c.asc };
    const b = body || 'Sun'; return { text: `Your ${b} is in ${sign(c.planets[b].lon)}`, sub: 'From your saved birthday', href: 'pages/my-chart.html', body: b, lon: c.planets[b].lon };
  }
  if (has(' eclipse')) {
    const kind = has(' moon ', ' lunar ') ? 'Moon' : has(' sun ', ' solar ') ? 'Sun' : null, e = eventsBetween(now, new Date(+now + 800 * DAY), []).find(x => x.type === 'eclipse' && (!kind || x.body === kind));
    return e && { text: e.text, sub: `${stamp(e.date, now)}, ${when(e.date, now)}. It shows only from part of the Earth.`, href: 'pages/cycles.html', body: e.body, lon: bodyPosition(e.body, e.date).lon };
  }
  const quarter = has(' full moon', ' fullmoon') ? 2 : has(' new moon', ' newmoon') ? 0 : has(' first quarter') ? 1 : has(' last quarter', ' third quarter') ? 3 : -1;
  if (quarter >= 0) { const list = nextPhases(now, 9).filter(p => p.quarter === quarter), p = list[0], l = bodyPosition('Moon', p.date).lon; return { text: `${p.name} in ${sign(l)}: ${stamp(p.date, now)}`, sub: `${when(p.date, now).replace(/^./, c => c.toUpperCase())}. The one after is ${fmtDay(list[1].date)}.`, href: 'pages/calendar-wheel.html', body: 'Moon', lon: l }; }
  if (has(' solstice', ' equinox')) { const y = [now.getFullYear(), now.getFullYear() + 1].flatMap(y => { const s = Astronomy.Seasons(y); return [['March equinox', s.mar_equinox], ['June solstice', s.jun_solstice], ['September equinox', s.sep_equinox], ['December solstice', s.dec_solstice]]; }).map(([n, t]) => ({ n, date: t.date })).filter(x => x.date > now && (!has(' solstice') || /sol/.test(x.n)) && (!has(' equinox') || /equ/.test(x.n)))[0]; return { text: `${y.n}: ${stamp(y.date, now)}`, sub: `${when(y.date, now).replace(/^./, c => c.toUpperCase())}. The Sun enters ${sign(bodyPosition('Sun', new Date(+y.date + 6e4)).lon)}.`, href: 'pages/calendar-wheel.html', body: 'Sun', lon: bodyPosition('Sun', y.date).lon }; }
  if (has(' retrograde', ' backward', ' backwards')) {
    const b = body && body !== 'Sun' && body !== 'Moon' ? body : body ? null : 'Mercury'; if (!b) return { text: `${the(body)} never goes backward`, sub: 'Only the planets do, as seen from Earth', href: 'pages/planets.html', body, lon: bodyPosition(body, now).lon };
    const p = bodyPosition(b, now), next = bodyEvents(b, now, new Date(+now + 800 * DAY)).find(e => e.type === 'station');
    return { text: p.speed < 0 ? `Yes, ${b} is going backward until ${fmtDay(next.date)}` : `No, ${b} is going forward`, sub: p.speed < 0 ? 'Seen from Earth it seems to slip back. It never really turns round.' : `It turns backward on ${stamp(next.date, now)}.`, href: 'pages/planets.html#' + b.toLowerCase(), body: b, lon: p.lon };
  }
  if (has(' this hour', ' planetary hour', ' hour now', ' rules now')) {
    if (!ctx.place) return { text: 'Choose your town and I can tell you', sub: 'The hours run from your own sunrise', href: 'pages/book1/planetary-hours.html' };
    let h = null; try { h = planetaryHour(now, ctx.place.lat, ctx.place.lon, { timeZone: ctx.zone || Intl.DateTimeFormat().resolvedOptions().timeZone }); } catch { /* no sunrise there today */ }
    if (!h) return null; const [a, z] = h.isNight ? [h.sunset, h.nextSunrise] : [h.sunrise, h.sunset], end = new Date(+a + (z - a) * ((h.hourNumber - 1) % 12 + 1) / 12);
    return { text: `This is the hour of ${h.ruler === 'Sun' || h.ruler === 'Moon' ? 'the ' + h.ruler : h.ruler}, until ${fmtTime(end)}`, sub: `Counted from sunrise in ${ctx.place.name || 'your town'}`, href: 'pages/book1/planetary-hours.html', body: h.ruler, lon: bodyPosition(h.ruler, now).lon };
  }
  if (has(' sunrise', ' sunset') && !dt) {
    if (!ctx.place) return { text: 'Choose your town and I can tell you', sub: 'It stays in this browser', href: 'pages/book1/planetary-hours.html' };
    const o = new Astronomy.Observer(ctx.place.lat, ctx.place.lon, 0), up = has(' sunrise'), t = Astronomy.SearchRiseSet('Sun', o, up ? 1 : -1, now, 2); return t && { text: `Next ${up ? 'sunrise' : 'sunset'}: ${fmtTime(t.date)}`, sub: `${when(t.date, now).replace(/^./, c => c.toUpperCase())}, ${ctx.place.name || 'your town'}`, href: 'pages/book1/planetary-hours.html', body: 'Sun', lon: bodyPosition('Sun', now).lon };
  }
  if (dt && (has(' sign', ' born', ' zodiac', ' star ', ' birthday') || body || dt.year)) {
    const at = new Date(Date.UTC(dt.y, dt.m - 1, dt.d, 12)); if (at.getUTCMonth() !== dt.m - 1 || dt.y < 1) return null; const b = body || 'Sun', l = h => bodyPosition(b, new Date(+at + h * 36e5)).lon, a = sign(l(-14)), z = sign(l(14)), day = at.toLocaleDateString(undefined, { timeZone: 'UTC', day: 'numeric', month: 'long', ...(dt.year ? { year: 'numeric' } : {}) });
    return { text: a === z ? `${the(b)} is in ${a} on ${day}` : `${the(b)} moves from ${a} to ${z} around ${day}`, sub: a === z ? (dt.year ? 'True anywhere on Earth that day' : 'Give the year too to be sure near the edges') : 'You need the time and place to tell', href: 'pages/my-chart.html', body: b, lon: l(0) };
  }
  const si = SIGNS.findIndex(s => q.includes(` ${s.toLowerCase()} `));
  if (si >= 0 && has(' season', ' when ', ' dates', ' start')) {
    const ev = bodyEvents('Sun', new Date(+now - 400 * DAY), new Date(+now + 400 * DAY)).filter(e => e.type === 'ingress'), i = ev.findIndex((e, k) => e.sign === si && ev[k + 1]?.date > now); if (i < 0) return null;
    return { text: `The Sun is in ${SIGNS[si]} from ${fmtDay(ev[i].date)} to ${fmtDay(ev[i + 1].date)}`, sub: ev[i].date < now ? 'That is now' : `It starts ${when(ev[i].date, now)}`, href: 'pages/signs.html#' + SIGNS[si].toLowerCase(), body: 'Sun', lon: si * 30 + 15 };
  }
  if (body === 'Moon' && has(' phase')) { const p = moonPhase(now), n = nextPhases(now, 1)[0]; return { text: `${Math.round(moonLit(now) * 100)}% lit and ${p < 180 ? 'growing' : 'shrinking'}`, sub: `${n.name} ${when(n.date, now)}, ${stamp(n.date, now)}`, href: 'pages/now.html', body, lon: bodyPosition('Moon', now).lon }; }
  if (body && has(' now', ' where ', ' today', ' what sign', ' which sign', ' in what', ' current', ' tonight', ' next')) {
    const p = bodyPosition(body, now), n = bodyEvents(body, now, new Date(+now + ({ Moon: 4, Sun: 35, Mercury: 90, Venus: 130, Mars: 260 }[body] || 900) * DAY)).find(e => e.type === 'ingress');
    return { text: `${the(body)} is in ${sign(p.lon)}`, sub: n ? `It ${n.text} ${when(n.date, now)}, ${stamp(n.date, now)}` : '', href: body === 'Moon' ? 'pages/now.html' : 'pages/planets.html#' + body.toLowerCase(), body, lon: p.lon };
  }
  return null;
}
