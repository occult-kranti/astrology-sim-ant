// planet-figures.js — seven little planet people, drawn for this site.
// Each carries what Lilly's Book I gives that planet: Saturn the gardener,
// Jupiter the judge, Mars the smith, and so on. Original drawings.
const INK = '#171522';
const C = { Sun: ['#ffd76a', '#f2a03a'], Moon: ['#f6f3ff', '#b9c1e8'], Mercury: ['#8df0dc', '#3fae9d'], Venus: ['#ffb9d6', '#ea6fa3'], Mars: ['#ff8f78', '#d9432f'], Jupiter: ['#cdbbff', '#8d6fe0'], Saturn: ['#e8c993', '#a87d42'] };
const s = (d, w = 2.6, x = '') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
const f = (d, c, w = 2.4) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const eye = (x, y, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + .8}" cy="${y - .9}" r=".9" fill="#fff"/>`;
const cheek = (x, y, c = '#e8574a') => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="2.8" fill="${c}" opacity=".38"/>`;
const ball = (n, cx = 60, cy = 62, r = 30) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#pf-${n})" stroke="${INK}" stroke-width="2.8"/>`;
const hatch = (cx, cy, r) => [0, 1, 2, 3].map(i => { const a = .55 + i * .2, b = 1.25 - i * .02; return s(`M${(cx + r * .97 * Math.cos(a)).toFixed(1)} ${(cy + r * .97 * Math.sin(a)).toFixed(1)}Q${(cx + r * .72 * Math.cos(a + .1)).toFixed(1)} ${(cy + r * .72 * Math.sin(a + .1)).toFixed(1)} ${(cx + r * .72 * Math.cos(b)).toFixed(1)} ${(cy + r * (.72 + i * .06) * Math.sin(b)).toFixed(1)}`, 1.1, ' opacity=".45"'); }).join('');
// arms, legs and handles use a line that shows on dark and light pages alike
const limb = (d, w = 3) => `<path d="${d}" fill="none" stroke="var(--fig-line,#c9bfae)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const legs = () => limb('M50 92v12h-7M68 92v12h7', 3.2);

const DRAW = {
  // a woodcut sun: straight and wavy rays by turns, a calm face, a small crown of light
  Sun: () => Array.from({ length: 16 }, (_, i) => { const a = i * 22.5; return `<g transform="rotate(${a} 60 60)">${i % 2 ? f('M56 32C52 25 64 21 58 10C68 17 66 26 64 32Z', '#f2a03a', 2) : f('M54 32L60 6L66 32Z', '#ffd76a', 2)}</g>`; }).join('') + ball('Sun', 60, 60, 29) + eye(50, 57) + eye(70, 57) + s('M45 50q5-4 10 0M65 50q5-4 10 0', 2) + s('M60 57q-4 9 1 10', 1.9) + s('M50 73q10 8 20 0', 2.6) + cheek(43, 67) + cheek(77, 67),
  // a crescent in a nightcap, lamp in hand
  Moon: () => f('M66 26A35 35 0 1 0 92 84A30 30 0 0 1 66 26Z', 'url(#pf-Moon)', 2.8) + f('M64 27C46 10 30 12 22 20C30 21 34 26 35 38C44 32 55 28 64 27Z', '#7f94ff') + `<circle cx="20" cy="22" r="5" fill="#ffd76a" stroke="${INK}" stroke-width="2.2"/>` + s('M33 55q5 4 9 1', 2.4) + cheek(37, 66) + s('M41 74q4 4 9 1', 2.4) + limb('M88 88L99 78V46') + f('M92 52h14l3 14h-20Z', '#ffd76a') + `<circle cx="99" cy="60" r="3" fill="#fff"/>`,
  // the messenger: winged cap, letter, on the run
  Mercury: () => ball('Mercury', 58, 64, 26) + hatch(58, 64, 26) + f('M34 52C36 34 80 34 82 52C70 46 46 46 34 52Z', '#3fae9d') + f('M36 44C24 42 16 34 14 24C24 28 32 30 40 38Z', '#fff') + f('M80 44C92 42 100 34 102 24C92 28 84 30 76 38Z', '#fff') + eye(49, 62) + eye(67, 62) + s('M50 74q9 6 17-2', 2.5) + limb('M52 90L42 103h-7M66 89L82 99l6-5', 3.2) + limb('M84 72L95 66') + f('M90 54h20v14H90Z', '#fff8e6') + s('M90 54l10 8l10-8', 2),
  // with a looking-glass and a rose
  Venus: () => ball('Venus', 58, 64, 27) + hatch(58, 64, 27) + f('M30 66C24 34 92 30 87 66C80 52 70 46 58 47C46 46 37 52 30 66Z', '#8b3b63') + `<g>${f('M74 40c-6-6 0-14 6-10c6-6 14 2 9 8c4 6-3 12-8 8c-5 3-9-1-7-6Z', '#ff5a78')}${s('M80 37q3-2 4 2', 1.6)}</g>` + eye(48, 65) + eye(68, 65) + s('M43 62l-3-4M73 62l3-4', 1.8) + s('M52 76q6 5 12 0', 2.5) + cheek(42, 73) + cheek(74, 73) + legs() + limb('M31 76L17 80') + `<ellipse cx="17" cy="55" rx="9" ry="12" fill="#dff3ff" stroke="${INK}" stroke-width="2.6"/>` + limb('M17 67v18') + s('M13 58l6-8', 1.6),
  // the smith: iron cap, hammer, sparks
  Mars: () => ball('Mars', 58, 65, 27) + hatch(58, 65, 27) + f('M31 58C32 28 84 28 85 58Q58 48 31 58Z', '#8a93a6') + f('M55 30C54 18 62 12 72 14C66 18 66 24 63 31Z', '#ff6a55') + s('M42 60l10 4M74 60l-10 4', 3) + eye(49, 68) + eye(67, 68) + s('M50 81q8-5 16 0', 2.7) + legs() + limb('M85 72L97 64M97 82V42', 3.4) + f('M86 32h22v13H86Z', '#c8cedb') + limb('M20 60l-7-4M19 70h-8M22 80l-6 5', 2.2),
  // the judge at a feast: gown, chain, broad smile
  Jupiter: () => ball('Jupiter', 60, 62, 33) + s('M29 54q31 9 62 0M28 68q32 10 64 0', 3.2, ' opacity=".28"') + f('M36 32L40 14L50 25L60 10L70 25L80 14L84 32Q60 24 36 32Z', '#ffd35c') + eye(49, 56) + eye(71, 56) + s('M44 48q5-4 10 0M66 48q5-4 10 0', 2.2) + f('M46 66Q60 84 74 66Q60 71 46 66Z', '#fff') + cheek(41, 65) + cheek(79, 65) + limb('M52 96v9h-7M68 96v9h7', 3.2) + limb('M93 72L105 60') + f('M98 44h14l-2 14q-5 4-10 0Z', '#e9bd62'),
  // the old gardener: his ring is a straw hat, with a pruning hook
  Saturn: () => ball('Saturn', 58, 66, 26) + hatch(58, 66, 26) + f('M36 78Q58 116 80 78Q70 86 58 85Q46 86 36 78Z', '#f3efe6') + `<g transform="rotate(-9 58 46)">${`<ellipse cx="58" cy="47" rx="45" ry="10" fill="#d9b072" stroke="${INK}" stroke-width="2.6"/>`}${f('M38 45C38 20 78 20 78 45Q58 52 38 45Z', '#e8c993')}${s('M39 40Q58 47 77 40', 3.4)}</g>` + eye(49, 65, 2.4) + eye(68, 65, 2.4) + s('M43 59l9 1M65 60l9-1', 2) + s('M58 65q-4 8 1 9', 1.9) + s('M51 79q7-3 14 0', 2.3) + limb('M84 74L97 70M97 106V48', 3.2) + f('M97 48C96 34 108 30 114 38C108 38 104 42 103 50Z', '#c8cedb'),
};
export const FIGURES = Object.keys(DRAW);
let n = 0;
export function figure(name, size = 120, { label = '' } = {}) {
  if (!DRAW[name]) return '';
  const id = `pf${++n}-`, svg = DRAW[name]().replaceAll('url(#pf-', `url(#${id}`);
  return `<svg class="pfig" viewBox="0 0 120 112" width="${size}" height="${Math.round(size * 112 / 120)}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><defs><radialGradient id="${id}${name}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${C[name][0]}"/><stop offset="1" stop-color="${C[name][1]}"/></radialGradient></defs>${svg}</svg>`;
}
