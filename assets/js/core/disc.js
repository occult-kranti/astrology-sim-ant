// disc.js — small drawings in the site's one color rule (core/hue.js).
import { lonColor, signColor, inkOn, CIRCLE, COLOR_NAMES, INK, mix } from './hue.js';
import { PLANET_GLYPHS, MODERN_GLYPHS, SIGN_GLYPHS, SIGNS } from './astro.js';
const GL = { ...PLANET_GLYPHS, ...MODERN_GLYPHS }, D = Math.PI / 180;
// Copperplate shading for a ball lit from the upper left: each line swells where
// the ball turns from the light, the way an engraver cuts it.
export function ballLines(R = 29, gap = 2.7, cx = 32, cy = 32, weight = 1.9) {
  let d = ''; const f = v => v.toFixed(1);
  for (let y0 = -R + gap; y0 < R; y0 += gap) {
    const h = Math.sqrt(Math.max(0, R * R - y0 * y0)), top = [], bot = [];
    for (let k = 0; k <= 12; k++) {
      const x = -h + 2 * h * k / 12, bow = 2.6 * (1 - (x / R) ** 2) * (y0 / R), y = y0 + bow, nx = x / R, ny = y / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), dark = Math.max(0, .42 - (-.52 * nx - .55 * ny + .65 * nz)) / 1.25, t = weight * Math.min(1, dark) / 2;
      if (t > .06) { top.push([cx + x, cy + y - t]); bot.unshift([cx + x, cy + y + t]); }
    }
    if (top.length > 1) d += 'M' + top.concat(bot).map(q => q.map(f).join(' ')).join('L') + 'Z';
  }
  return d;
}
const BALL = ballLines();
// a planet as a small engraved ball, washed with the tint of the place it stands in
export const planetDisc = (name, lon, size = 64) => { const c = lonColor(lon), big = size >= 52; return `<svg class="pdisc" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${c}" opacity=".55"/>${big ? `<path d="${BALL}" fill="var(--ui-ink)" opacity=".8"/>` : ''}<circle cx="32" cy="32" r="30" fill="none" stroke="var(--ui-ink)" stroke-width="${big ? 1.5 : 2.4}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-size="${big ? 34 : 38}" fill="${INK}" ${big ? `stroke="${mix(c, '#efe3c8', .45)}" stroke-width="7" stroke-linejoin="round" paint-order="stroke" ` : ''}style="font-family:Astro">${GL[name] || ''}</text></svg>`; };
export const signDisc = (i, size = 40) => { const c = signColor(i); return `<svg class="pdisc" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${c}" opacity=".55"/><circle cx="32" cy="32" r="30.4" fill="none" stroke="var(--ui-ink)" stroke-width="2"/><circle cx="32" cy="32" r="26.6" fill="none" stroke="var(--ui-ink)" stroke-width=".8"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-size="32" fill="${INK}" style="font-family:Astro">${SIGN_GLYPHS[i]}</text></svg>`; };
const at = (l, r) => [250 - r * Math.cos(l * D), 250 + r * Math.sin(l * D)].map(v => v.toFixed(1)).join(' ');
export const wedge = (a, b, r0, r1) => `M${at(a, r1)}A${r1} ${r1} 0 0 0 ${at(b, r1)}L${at(b, r0)}A${r0} ${r0} 0 0 1 ${at(a, r0)}Z`;
// The color circle with one sign picked out: its triangle of three colors and
// the one color straight across from it.
export function colorCircle(pick) {
  const tri = [pick, pick + 4, pick + 8].map(i => i % 12), opp = (pick + 6) % 12, mid = i => i * 30 + 15;
  return `<svg class="cc" viewBox="0 0 500 500" role="group" aria-label="The twelve signs as a color circle">${CIRCLE.map((c, i) => { const on = tri.includes(i) || i === opp; return `<g class="cc-s${i === pick ? ' is-on' : ''}" data-i="${i}" role="button" tabindex="0" aria-pressed="${i === pick}" aria-label="${SIGNS[i]}, ${COLOR_NAMES[i].toLowerCase()}"><path d="${wedge(i * 30 + .5, i * 30 + 29.5, 168, i === pick ? 248 : on ? 238 : 226)}" fill="${c}" stroke="var(--ui-ink)" stroke-width="1.2"/><text x="${at(mid(i), 200).split(' ')[0]}" y="${at(mid(i), 200).split(' ')[1]}" text-anchor="middle" dominant-baseline="central" font-size="30" fill="${inkOn(c)}" style="font-family:Astro">${SIGN_GLYPHS[i]}</text></g>`; }).join('')}
  <path d="M${tri.map(i => at(mid(i), 156)).join('L')}Z" fill="var(--ui-surface-2)"/>${tri.map(i => `<circle cx="${at(mid(i), 104).split(' ')[0]}" cy="${at(mid(i), 104).split(' ')[1]}" r="26" fill="${CIRCLE[i]}"/>`).join('')}<circle cx="${at(mid(opp), 128).split(' ')[0]}" cy="${at(mid(opp), 128).split(' ')[1]}" r="20" fill="${CIRCLE[opp]}"/></svg>`;
}
// The Sun's path for one day: the lit part is the part already gone by.
export function dayArc(rise, set, now, size = 210) {
  const up = now >= rise && now <= set, f = Math.min(1, Math.max(0, (now - rise) / (set - rise))), a = Math.PI * (1 - f), x = 105 + 88 * Math.cos(a), y = 104 - 88 * Math.sin(a);
  const rays = Array.from({ length: 33 }, (_, i) => { const q = Math.PI * (i + 1) / 34, r0 = 34 + (i % 2) * 5, r1 = i % 2 ? 60 : 78; return `M${(105 + r0 * Math.cos(q)).toFixed(1)} ${(104 - r0 * Math.sin(q)).toFixed(1)}L${(105 + r1 * Math.cos(q)).toFixed(1)} ${(104 - r1 * Math.sin(q)).toFixed(1)}`; }).join('');
  return `<svg viewBox="0 0 210 130" width="${size}" aria-hidden="true"><path d="M17 104A88 88 0 0 1 193 104" fill="none" stroke="var(--ui-ink)" stroke-width="1.6"/><path d="M75 104A30 30 0 0 1 135 104Z" fill="#d8b160" stroke="var(--ui-ink)" stroke-width="1.6"/><path d="${rays}" stroke="var(--ui-ink)" stroke-width="1.1" opacity="${up ? .9 : .45}"/><path d="M0 104H210M8 109H202M22 114H188M40 119H170M64 124H146" stroke="var(--ui-ink)" stroke-width="1.2"/>${up ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="var(--ui-danger)" stroke="var(--ui-ink)" stroke-width="1.4"/>` : `<circle cx="${now < rise ? 40 : 170}" cy="116" r="7" fill="var(--ui-ink)" stroke="var(--ui-canvas)" stroke-width="2"/>`}</svg>`;
}
