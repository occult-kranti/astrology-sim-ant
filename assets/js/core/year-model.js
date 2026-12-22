// year-model.js — one year, day by day at noon UTC: where each planet is and
// how Lilly's table of essential dignity scores it there. Feeds the tunnel in
// 3D and the flat strip, so both show the same numbers.
import { skyPosition, signOf } from './astro.js';
import { essentialDignity } from './dignities.js';
import { eventsBetween } from './sky-facts.js';
export const OLD = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], NEW = ['Uranus', 'Neptune', 'Pluto'];
// from: year and month (0 to 11) to begin on; twelve or thirteen months follow.
export async function yearModel(year, month = 0, span = 12, progress = null) {
  const t0 = Date.UTC(year, month, 1), start = t0 + 432e5, n = Math.round((Date.UTC(year, month + span, 1) - t0) / 864e5), dates = Array.from({ length: n }, (_, i) => new Date(start + i * 864e5)), bodies = {};
  let t = performance.now();
  for (const b of [...OLD, ...NEW]) {
    const lon = [], speed = [], score = [];
    for (let i = 0; i < n; i++) { const p = skyPosition(b, dates[i]); lon.push(p.lon); speed.push(p.speed); score.push(OLD.includes(b) ? essentialDignity(b, p.lon, true).total : 0); if (performance.now() - t > 24) { await new Promise(r => setTimeout(r)); t = performance.now(); } }
    const w = b === 'Moon' ? 0 : 8, smooth = score.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { s += score[j]; k++; } return s / k; });
    bodies[b] = { lon, speed, score, smooth }; progress?.(b);
  }
  const months = Array.from({ length: span }, (_, k) => ({ i: Math.round((Date.UTC(year, month + k, 1) - t0) / 864e5), mid: new Date(Date.UTC(year, month + k, 15)) }));
  return { year, month, n, t0, months, dates, bodies, events: eventsBetween(new Date(t0), new Date(t0 + n * 864e5)) };
}
export const signAt = (m, b, i) => signOf(m.bodies[b].lon[i]).name;
export const dayIndex = (m, date) => Math.max(0, Math.min(m.n - 1, Math.floor((+date - m.t0) / 864e5)));
