// ============================================================================
//  considerations.js — Lilly's "Considerations before Judgement" (CA Bk 2,
//  pp.121-123): the cautions that tell the astrologer whether a horary figure
//  is radical (fit to be judged). Lilly intends these as flags for reflection,
//  NOT as automatic bars to judgement — so we report them as advisories.
// ============================================================================
import { norm360, signOf, bodyPosition } from './astro.js';
import { DOMICILE } from './data/dignities-data.js';

const VOC_EXCEPTION = ['Taurus', 'Cancer', 'Sagittarius', 'Pisces']; // Moon "performs somewhat" here

// Is the Moon void of course? Lilly: a planet is void "when he is separated
// from a Planet, nor doth forthwith, during his being in that Signe, apply to
// any other". So the test is whether she completes any Ptolemaic aspect before
// she leaves her present sign, however wide that aspect is now.
// The Moon always outruns the other six, so her distance from each only grows:
// compare it now and at the moment she changes sign, and see whether it passed
// through 0, 60, 90, 120 or 180 degrees on the way.
// (Before December 2026 this looked only at aspects already within orb, and
// disagreed with the ephemeris in about one chart in six.)
const VOC_BODIES = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const VOC_POINTS = [0, 60, 90, 120, 180, 240, 270, 300, 360];
export function moonSignExit(chart) {
  const moon = chart.planets.Moon, target = (signOf(moon.lon).index + 1) * 30;
  let t = +new Date(chart.date), lon = moon.lon, speed = Math.abs(moon.speed) || 13.18;
  for (let i = 0; i < 6; i++) {
    const gap = ((target - lon + 540) % 360) - 180;
    if (Math.abs(gap) < 1e-5) break;
    t += gap / speed * 86400000;
    const p = bodyPosition('Moon', new Date(t)); lon = p.lon; speed = p.speed;
  }
  return new Date(t);
}
export function moonNextAspects(chart) {
  const moon = chart.planets.Moon, exact = chart.date && Number.isFinite(+new Date(chart.date));
  const exit = exact ? moonSignExit(chart) : null;
  const days = exact ? (exit - new Date(chart.date)) / 86400000 : (30 - signOf(moon.lon).degInSign) / (Math.abs(moon.speed) || 13.18);
  const out = [];
  for (const name of VOC_BODIES) {
    const p = chart.planets[name]; if (!p) continue;
    const from = norm360(moon.lon - p.lon);
    const moonGain = (30 - signOf(moon.lon).degInSign);
    const planetGain = exact ? ((bodyPosition(name, exit).lon - p.lon + 540) % 360) - 180 : (p.speed || 0) * days;
    const to = from + moonGain - planetGain;
    for (const point of VOC_POINTS) if (point > from && point <= to) out.push({ planet: name, angle: point > 180 ? 360 - point : point, inDays: days * (point - from) / (to - from) });
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}
export function moonVoidOfCourse(chart) { return moonNextAspects(chart).length === 0; }

// Via combusta: Moon between 15° Libra and 15° Scorpio (195°–225°).
export function moonInViaCombusta(chart) {
  const l = chart.planets.Moon.lon;
  return l >= 195 && l <= 225;
}

// Run the full set of considerations. Returns advisories with severity.
export function considerations(chart, planetaryHourRuler) {
  const out = [];
  const asc = chart.asc, ascDeg = signOf(asc).degInSign;
  const lordAsc = DOMICILE[signOf(asc).index];

  // 1. Early ascendant — matter not yet ripe
  if (ascDeg < 3)
    out.push({ severity: 'caution', text: `Few degrees ascend (${ascDeg.toFixed(0)}° on the cusp) — the matter may not be ripe for judgement, or is too early to read.` });
  // 2. Late ascendant — matter elapsed / querent already committed
  if (ascDeg > 27)
    out.push({ severity: 'caution', text: `Late degrees ascend (${ascDeg.toFixed(0)}°) — the matter may be already decided or out of the querent's hands.` });

  // 3. Moon void of course
  if (moonVoidOfCourse(chart)) {
    const sign = signOf(chart.planets.Moon.lon).name;
    const soft = VOC_EXCEPTION.includes(sign);
    out.push({ severity: soft ? 'note' : 'caution',
      text: `The Moon is void of course${soft ? ` — though in ${sign} she still "performs somewhat", per Lilly` : ' — ordinarily "nothing will come of the matter"'}.` });
  }
  // 4. Via combusta
  if (moonInViaCombusta(chart))
    out.push({ severity: 'caution', text: 'The Moon is in the Via Combusta (15° Libra–15° Scorpio) — Lilly counsels care in judging.' });

  // 5. Saturn in the 1st (esp. retrograde)
  const sat = chart.planets.Saturn;
  if (sat.house === 1)
    out.push({ severity: 'caution', text: `Saturn is in the 1st house${sat.retrograde ? ' and retrograde' : ''} — "the matter seldom comes to good."` });
  // 6. Saturn (or a malefic) in the 7th — reflects on the astrologer
  if (sat.house === 7)
    out.push({ severity: 'caution', text: 'Saturn is in the 7th house — Lilly warns this "corrupts the judgement of the Astrologer"; judge with humility.' });

  // 7. Lord of the Ascendant combust
  const lord = chart.planets[lordAsc];
  if (lord) {
    const fromSun = Math.min(norm360(lord.lon - chart.planets.Sun.lon), norm360(chart.planets.Sun.lon - lord.lon));
    if (fromSun <= 8.5 && lordAsc !== 'Sun')
      out.push({ severity: 'caution', text: `The Lord of the Ascendant (${lordAsc}) is combust — "neither will the question take, nor the querent be regulated."` });
  }

  // 8. Radicality: Lord of the hour and Lord of the Ascendant agree
  if (planetaryHourRuler) {
    const agree = planetaryHourRuler === lordAsc || sameTriplicity(planetaryHourRuler, lordAsc);
    out.push({ severity: agree ? 'good' : 'note',
      text: agree
        ? `Radical: the Lord of the Hour (${planetaryHourRuler}) agrees with the Lord of the Ascendant (${lordAsc}) — a sign the figure is fit to judge.`
        : `The Lord of the Hour (${planetaryHourRuler}) and Lord of the Ascendant (${lordAsc}) are not of one triplicity or nature — a weaker testimony of radicality.` });
  }

  if (!out.some(o => o.severity === 'caution'))
    out.unshift({ severity: 'good', text: 'No strong considerations stand against judging this figure.' });
  return { lordAsc, advisories: out };
}

// crude triplicity-agreement test for the radicality consideration
const TRIP = {
  Fire: ['Sun', 'Jupiter'], Earth: ['Venus', 'Moon'], Air: ['Saturn', 'Mercury'], Water: ['Mars']
};
function sameTriplicity(a, b) {
  return Object.values(TRIP).some(set => set.includes(a) && set.includes(b));
}
