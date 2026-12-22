// disc.js — small drawings in the site's one color rule (core/hue.js).
import { lonColor, signColor, inkOn, CIRCLE, COLOR_NAMES } from './hue.js';
import { PLANET_GLYPHS, MODERN_GLYPHS, SIGN_GLYPHS, SIGNS } from './astro.js';
const GL = { ...PLANET_GLYPHS, ...MODERN_GLYPHS }, D = Math.PI / 180;
// a planet as a flat disc in the color of the place it stands in
export const planetDisc = (name, lon, size = 64) => { const c = lonColor(lon); return `<svg class="pdisc" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="${c}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-size="37" fill="${inkOn(c)}" style="font-family:Astro">${GL[name] || ''}</text></svg>`; };
export const signDisc = (i, size = 40) => { const c = signColor(i); return `<svg class="pdisc" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="${c}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-size="34" fill="${inkOn(c)}" style="font-family:Astro">${SIGN_GLYPHS[i]}</text></svg>`; };
const at = (l, r) => [250 - r * Math.cos(l * D), 250 + r * Math.sin(l * D)].map(v => v.toFixed(1)).join(' ');
export const wedge = (a, b, r0, r1) => `M${at(a, r1)}A${r1} ${r1} 0 0 0 ${at(b, r1)}L${at(b, r0)}A${r0} ${r0} 0 0 1 ${at(a, r0)}Z`;
// The color circle with one sign picked out: its triangle of three colors and
// the one color straight across from it.
export function colorCircle(pick) {
  const tri = [pick, pick + 4, pick + 8].map(i => i % 12), opp = (pick + 6) % 12, mid = i => i * 30 + 15;
  return `<svg class="cc" viewBox="0 0 500 500" role="group" aria-label="The twelve signs as a color circle">${CIRCLE.map((c, i) => { const on = tri.includes(i) || i === opp; return `<g class="cc-s${i === pick ? ' is-on' : ''}" data-i="${i}" role="button" tabindex="0" aria-pressed="${i === pick}" aria-label="${SIGNS[i]}, ${COLOR_NAMES[i].toLowerCase()}"><path d="${wedge(i * 30 + .5, i * 30 + 29.5, 168, i === pick ? 248 : on ? 238 : 226)}" fill="${c}"/><text x="${at(mid(i), 200).split(' ')[0]}" y="${at(mid(i), 200).split(' ')[1]}" text-anchor="middle" dominant-baseline="central" font-size="30" fill="${inkOn(c)}" style="font-family:Astro">${SIGN_GLYPHS[i]}</text></g>`; }).join('')}
  <path d="M${tri.map(i => at(mid(i), 156)).join('L')}Z" fill="var(--ui-surface-2)"/>${tri.map(i => `<circle cx="${at(mid(i), 104).split(' ')[0]}" cy="${at(mid(i), 104).split(' ')[1]}" r="26" fill="${CIRCLE[i]}"/>`).join('')}<circle cx="${at(mid(opp), 128).split(' ')[0]}" cy="${at(mid(opp), 128).split(' ')[1]}" r="20" fill="${CIRCLE[opp]}"/></svg>`;
}
// The Sun's path for one day: the lit part is the part already gone by.
export function dayArc(rise, set, now, size = 210) {
  const up = now >= rise && now <= set, f = Math.min(1, Math.max(0, (now - rise) / (set - rise))), a = Math.PI * (1 - f), x = 105 + 88 * Math.cos(a), y = 104 - 88 * Math.sin(a);
  return `<svg viewBox="0 0 210 130" width="${size}" aria-hidden="true"><path d="M17 104A88 88 0 0 1 193 104Z" fill="#f7d046" opacity="${up ? 1 : .35}"/><path d="M0 104H210" stroke="var(--ui-ink)" stroke-width="2"/>${up ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="#f0862c" stroke="var(--ui-canvas)" stroke-width="3"/>` : `<circle cx="${now < rise ? 40 : 170}" cy="121" r="8" fill="var(--ui-muted)"/>`}</svg>`;
}
