// hue.js — the hand tints. Printed star maps were tinted by hand with a few thin
// washes. Here each of the twelve signs has one, in order round the zodiac, and
// a planet takes the wash of the place it stands in. The three signs of one
// element sit evenly spaced round the ring and opposite signs get opposite
// tints. The pairing is this site's own; Lilly's colors are on their own pages.
export const CIRCLE = ['#cb7460', '#d18a63', '#d59f5f', '#d8b160', '#d2bf76', '#a7ae74', '#86a487', '#74a29b', '#7699ab', '#7e89b0', '#9682a4', '#b67c8e'];
export const COLOR_NAMES = ['Vermilion', 'Coral', 'Apricot', 'Ochre', 'Straw', 'Olive', 'Sage', 'Verdigris', 'Sky blue', 'Indigo', 'Violet', 'Rose'];
const lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const gam = c => Math.round(255 * Math.min(1, Math.max(0, c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055)));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function toLab(hex) {
  const [r, g, b] = rgb(hex).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
export function fromLab([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(c => gam(c).toString(16).padStart(2, '0')).join('');
}
export const mix = (a, b, t) => { const A = toLab(a), B = toLab(b); return fromLab(A.map((x, i) => x + (B[i] - x) * t)); };
export const signColor = i => CIRCLE[((i % 12) + 12) % 12];
// the color at a longitude: pure at the middle of a sign, blending at its edges
export function lonColor(lon) { const p = ((lon % 360) + 360) % 360 / 30 - .5, i = Math.floor(p); return mix(signColor(i), signColor(i + 1), p - i); }
// the same place as an ink dark enough to draw or write with
export const inkOf = hex => { const [L, a, b] = toLab(hex); return fromLab([Math.min(L, .5), a * 1.15, b * 1.15]); };
export const INK = '#24170e', RED = '#98291b';
export const inkOn = hex => toLab(hex)[0] > .52 ? INK : '#f3e8cf';
