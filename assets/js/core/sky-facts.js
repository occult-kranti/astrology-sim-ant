// sky-facts.js — small, dated facts about the sky, solved from the ephemeris:
// phases, sign changes, stations, and the next dates for one planet. Pages,
// the top bar and the planet cards all read these, so they always agree.
import * as Astronomy from '../lib/astronomy.js';
import { skyPosition as bodyPosition, signOf, SIGNS, norm360 } from './astro.js';

const DAY = 86400000;
const signed = d => ((d + 540) % 360) - 180;
export const PHASES = ['New Moon', 'First quarter', 'Full Moon', 'Last quarter'];
export const moonPhase = date => { const m = bodyPosition('Moon', date).lon, s = bodyPosition('Sun', date).lon; return norm360(m - s); };
export const moonLit = date => (1 - Math.cos(moonPhase(date) * Math.PI / 180)) / 2;

export function nextPhases(from, count = 4) {
  const out = []; let q = Astronomy.SearchMoonQuarter(from);
  while (out.length < count) { out.push({ date: q.time.date, quarter: q.quarter, name: PHASES[q.quarter] }); q = Astronomy.NextMoonQuarter(q); }
  return out;
}
const solve = (f, a, b) => { // root of f between two instants (ms), to under a second
  let fa = f(a); for (let i = 0; i < 48 && b - a > 500; i++) { const m = (a + b) / 2, fm = f(m); if ((fa <= 0) === (fm <= 0)) { a = m; fa = fm; } else b = m; } return new Date((a + b) / 2);
};
const STEP = { Moon: .5, Mercury: 1, Venus: 2, Sun: 5, Mars: 3, Jupiter: 6, Saturn: 6, Uranus: 8, Neptune: 8, Pluto: 8 };
// Sign changes (either way) and stations of one body between two instants.
export function bodyEvents(name, from, to) {
  const out = [], step = (STEP[name] || 3) * DAY, end = +to;
  let t0 = +from, p0 = bodyPosition(name, new Date(t0));
  while (t0 < end) {
    const t1 = Math.min(end, t0 + step), p1 = bodyPosition(name, new Date(t1)), i0 = Math.floor(p0.lon / 30), i1 = Math.floor(p1.lon / 30);
    const station = name !== 'Sun' && name !== 'Moon' && (p0.speed < 0) !== (p1.speed < 0) ? solve(t => bodyPosition(name, new Date(t)).speed, t0, t1) : null;
    if (i0 !== i1) {
      const fwd = signed(p1.lon - p0.lon) > 0, edge = (fwd ? i1 : i0) * 30;
      const date = solve(t => signed(bodyPosition(name, new Date(t)).lon - edge), t0, t1);
      out.push({ date, type: 'ingress', body: name, sign: fwd ? i1 : i0 === 0 ? 11 : i0 - 1, back: !fwd, text: `${fwd ? 'enters' : 'backs into'} ${SIGNS[fwd ? i1 : (i0 + 11) % 12]}` });
    }
    if (station) { const p = bodyPosition(name, station); const turn = p1.speed < 0; out.push({ date: station, type: 'station', body: name, sign: signOf(p.lon).index, retro: turn, text: turn ? `turns backward in ${signOf(p.lon).name}` : `turns forward in ${signOf(p.lon).name}` }); }
    t0 = t1; p0 = p1;
  }
  return out.sort((a, b) => a.date - b.date);
}
const HORIZON = { Moon: 9, Mercury: 130, Venus: 200, Sun: 95, Mars: 420, Jupiter: 560, Saturn: 700, Uranus: 900, Neptune: 900, Pluto: 900 };
export function nextDates(name, from = new Date(), n = 4) {
  const ev = bodyEvents(name, from, new Date(+from + (HORIZON[name] || 300) * DAY));
  if (name === 'Moon') for (const p of nextPhases(from, 2)) ev.push({ date: p.date, type: 'phase', body: 'Moon', text: `${p.name} in ${signOf(bodyPosition('Moon', p.date).lon).name}` });
  return ev.sort((a, b) => a.date - b.date).slice(0, n);
}
// Every event of a year that the tunnel, the wheel and the lists need.
export const yearEvents = year => eventsBetween(new Date(Date.UTC(year, 0, 1)), new Date(Date.UTC(year + 1, 0, 1)));
export function eventsBetween(a, b, bodies = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']) {
  const out = bodies.flatMap(n => bodyEvents(n, a, b));
  let q = Astronomy.SearchMoonQuarter(a);
  while (q.time.date < b) { const d = q.time.date; out.push({ date: d, type: 'phase', body: 'Moon', quarter: q.quarter, sign: signOf(bodyPosition('Moon', d).lon).index, text: `${PHASES[q.quarter]} in ${signOf(bodyPosition('Moon', d).lon).name}` }); q = Astronomy.NextMoonQuarter(q); }
  let l = Astronomy.SearchLunarEclipse(a); while (l.peak.date < b) { out.push({ date: l.peak.date, type: 'eclipse', body: 'Moon', kind: l.kind, text: `${{ penumbral: 'Faint', partial: 'Partial', total: 'Total' }[l.kind]} eclipse of the Moon` }); l = Astronomy.NextLunarEclipse(l.peak); }
  let s = Astronomy.SearchGlobalSolarEclipse(a); while (s.peak.date < b) { out.push({ date: s.peak.date, type: 'eclipse', body: 'Sun', kind: s.kind, text: `${{ partial: 'Partial', annular: 'Ring', total: 'Total' }[s.kind] || 'Partial'} eclipse of the Sun` }); s = Astronomy.NextGlobalSolarEclipse(s.peak); }
  return out.sort((x, y) => x.date - y.date);
}
export const degText = lon => { const s = signOf(lon), m = Math.floor((lon % 30) * 60 + 1e-6); return `${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′ ${s.name}`; };
export const fmtDay = (d, y = false) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(y || d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
export const fmtTime = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
