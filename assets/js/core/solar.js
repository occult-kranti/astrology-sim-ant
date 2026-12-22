// solar.js — where the planets stand round the Sun, and as seen from the Earth.
// Positions come from the same engine as every chart (astronomy-engine), turned
// into the ecliptic. Lengths are astronomical units, angles are degrees.
import * as A from '../lib/astronomy.js';
import { skyPosition, signOf, norm360 } from './astro.js';
const D = Math.PI / 180, E0 = 23.4392911 * D, ce = Math.cos(E0), se = Math.sin(E0);
export const WORLDS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
// year in days, day in hours (minus: turns the other way), width in km, moons known, name of the old sphere
export const FACTS = { Sun: { day: 609.1, km: 1391400, moons: 0 }, Moon: { year: 27.32, day: 655.7, km: 3474.8, moons: 0 }, Mercury: { year: 87.97, day: 1407.6, km: 4879, moons: 0 }, Venus: { year: 224.7, day: -5832.5, km: 12104, moons: 0 }, Earth: { year: 365.26, day: 23.934, km: 12742, moons: 1 }, Mars: { year: 686.98, day: 24.623, km: 6779, moons: 2 }, Jupiter: { year: 4332.6, day: 9.925, km: 139820, moons: 97 }, Saturn: { year: 10759, day: 10.656, km: 116460, moons: 274 }, Uranus: { year: 30688, day: -17.24, km: 50724, moons: 29 }, Neptune: { year: 60182, day: 16.11, km: 49244, moons: 16 }, Pluto: { year: 90560, day: -153.3, km: 2377, moons: 5 }, Halley: { year: 27500, day: 52.8, km: 11, moons: 0 } };
const ecl = v => [v.x, v.y * ce + v.z * se, v.z * ce - v.y * se];
// General precession, so directions are of the date like the signs, not of J2000.
const spin = (v, date) => { const a = (date.getTime() / 864e5 - 10957.5) / 36525 * 1.39697 * D, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
export const helio = (name, date) => name === 'Sun' ? [0, 0, 0] : name === 'Halley' ? spin(halley(date), date) : spin(ecl(A.HelioVector(name, date)), date);
export const geo = (name, date) => { if (name === 'Earth') return [0, 0, 0]; if (name === 'Halley') { const h = halley(date), e = ecl(A.HelioVector('Earth', date)); return spin(h.map((x, i) => x - e[i]), date); } return spin(ecl(A.GeoVector(name, date, true)), date); };
export const lonOf = v => norm360(Math.atan2(v[1], v[0]) / D), far = v => Math.hypot(...v);
// Halley's comet from its published orbit of the 1986 return. Pulls from the
// planets are left out, so far from 1986 it is a picture, not a prediction.
const H = { a: 17.834, e: .96714, i: 162.26 * D, o: 58.42 * D, w: 111.33 * D, t: Date.UTC(1986, 1, 9, 11), n: 2 * Math.PI / (75.46 * 365.25) };
export function halley(date) { let M = ((+date - H.t) / 864e5 * H.n) % (2 * Math.PI); if (M > Math.PI) M -= 2 * Math.PI; if (M < -Math.PI) M += 2 * Math.PI; let E = M + .85 * H.e * Math.sign(Math.sin(M) || 1); for (let k = 0; k < 40; k++) { const d = (E - H.e * Math.sin(E) - M) / (1 - H.e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-9) break; } const x = H.a * (Math.cos(E) - H.e), y = H.a * Math.sqrt(1 - H.e * H.e) * Math.sin(E), c = Math.cos(H.w), s = Math.sin(H.w), X = x * c - y * s, Y = x * s + y * c, C = Math.cos(H.i); return [X * Math.cos(H.o) - Y * C * Math.sin(H.o), X * Math.sin(H.o) + Y * C * Math.cos(H.o), Y * Math.sin(H.i)]; }
export const jupiterMoons = date => { const j = A.JupiterMoons(date); return [['Io', j.io], ['Europa', j.europa], ['Ganymede', j.ganymede], ['Callisto', j.callisto]].map(([n, v]) => [n, ecl(v)]); };
export const ringTilt = date => A.Illumination('Saturn', date).ring_tilt;
// one whole turn round the Sun, evenly in time, from today
export const orbit = (name, date, n = 180) => { const T = FACTS[name].year * 864e5; return Array.from({ length: n }, (_, i) => helio(name, new Date(+date + T * i / n))); };
// the path a planet draws round the Earth over some years
export const loops = (name, date, days, step) => { const o = []; for (let d = -days; d <= 0; d += step) o.push(geo(name, new Date(+date + d * 864e5))); return o; };
// Everything a card needs to say about one world on one day.
export function about(name, date) {
  const s = name === 'Earth' ? skyPosition('Sun', date) : name === 'Halley' ? { lon: lonOf(geo(name, date)), speed: 0 } : skyPosition(name, date), h = helio(name, date), h2 = helio(name, new Date(+date + 864e5)), g = geo(name, date);
  return { sign: signOf(s.lon).name, lon: s.lon, back: s.speed < 0, sun: far(h), earth: far(g), speed: far(h2.map((x, i) => x - h[i])) * 149597870.7 / 86400, light: far(g) * 499.004784 / 60, helio: lonOf(h) };
}

// one line for each world
export const SAY = {
  Sun: 'The lamp in the middle. It holds 99.8 percent of everything here.', Moon: 'Always shows us the same face. The dark seas are old lava.', Mercury: 'The quickest. Three of its days last exactly two of its years.', Venus: 'It turns backward, so slowly that its day is longer than its year.', Earth: 'The one we stand on. In a chart it sits in the middle and isn’t drawn.', Mars: 'Half the width of the Earth, with the tallest volcano known.', Jupiter: 'Heavier than all the other planets together. The red spot is a storm.', Saturn: 'The last planet the ancients knew, so they gave it time, age and limits.', Uranus: 'Found by William Herschel in 1781. It rolls along on its side.', Neptune: 'Found in 1846 where the mathematics said to look.', Pluto: 'Found in 1930, and called a dwarf planet since 2006. The heart is real.', Halley: 'Back in 2061. Its road here is a simple ellipse, so treat the place as rough.' };
