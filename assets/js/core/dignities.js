// ============================================================================
//  dignities.js — Essential & accidental dignity scoring, à la Lilly (CA Bk 1).
//  Produces the same "ledger" Lilly builds in his worked examples: a list of
//  dignities/debilities with point values, plus the net total.
// ============================================================================
import { signOf, norm360 } from './astro.js';
import {
  DOMICILE, DETRIMENT, EXALTATION, EXALT_BY_SIGN, TRIPLICITY_BY_SIGN, DIGNITY_SCORES,
  termRulerAt, faceRulerAt, FIXED_STARS, starLongitude, SOLAR, ORBS
} from './data/dignities-data.js';

// --- Essential dignity of a planet at a longitude, given chart sect (isDay) ---
export function essentialDignity(planet, lon, isDay) {
  const s = signOf(lon);
  const si = s.index, d = s.degInSign;
  const rows = [];

  // Domicile (+5) — only meaningful for the 7 planets
  if (DOMICILE[si] === planet) rows.push({ kind: 'Domicile', score: DIGNITY_SCORES.domicile });

  // Exaltation (+4)
  const ex = EXALTATION[planet];
  if (ex && ex.sign === si) rows.push({ kind: 'Exaltation', score: DIGNITY_SCORES.exaltation });

  // Triplicity (+3) — day/night ruler per Lilly
  const tri = TRIPLICITY_BY_SIGN[si];
  if (tri && ((isDay && tri.day === planet) || (!isDay && tri.night === planet)))
    rows.push({ kind: 'Triplicity', score: DIGNITY_SCORES.triplicity });

  // Term (+2)
  if (termRulerAt(si, d) === planet) rows.push({ kind: 'Term', score: DIGNITY_SCORES.term });

  // Face (+1)
  if (faceRulerAt(si, d) === planet) rows.push({ kind: 'Face', score: DIGNITY_SCORES.face });

  // Debilities
  let inDetriment = false, inFall = false;
  if (DETRIMENT[si] === planet) { rows.push({ kind: 'Detriment', score: DIGNITY_SCORES.detriment }); inDetriment = true; }
  // a planet's fall = the sign opposite its exaltation
  const oppEx = Object.entries(EXALTATION).find(([, e]) => (e.sign + 6) % 12 === si);
  if (oppEx && oppEx[0] === planet) { rows.push({ kind: 'Fall', score: DIGNITY_SCORES.fall }); inFall = true; }

  // Peregrine: a planet with NO essential dignity of its own AND not already
  // debilitated by detriment or fall (so we never double-count a debility).
  const hasDignity = rows.some(r => r.score > 0);
  let peregrine = false;
  if (!hasDignity && !inDetriment && !inFall) {
    peregrine = true;
    rows.push({ kind: 'Peregrine', score: DIGNITY_SCORES.peregrine });
  }

  const total = rows.reduce((a, r) => a + r.score, 0);
  return { rows, total, peregrine, dispositor: DOMICILE[si] };
}

// --- Accidental dignity, given the cast chart and a planet name ---
// Returns the list of accidental fortitudes/debilities with point values.
export function accidentalDignity(planet, chart) {
  const p = chart.planets[planet];
  const rows = [];
  const add = (kind, score) => rows.push({ kind, score });
  const house = p.house;
  const sun = chart.planets.Sun;

  // House placement
  const HOUSE_SCORE = { 1: 5, 10: 5, 7: 4, 4: 4, 11: 4, 2: 3, 5: 3, 9: 2, 3: 1, 12: -5, 8: -2, 6: -2 };
  if (HOUSE_SCORE[house] !== undefined) {
    const sc = HOUSE_SCORE[house];
    add(`In the ${ordinal(house)} house`, sc);
  }

  // Direct / retrograde / speed (luminaries excluded from direct/retro)
  if (planet !== 'Sun' && planet !== 'Moon' && planet !== 'NorthNode' && planet !== 'SouthNode' && planet !== 'Fortune') {
    if (p.retrograde) add('Retrograde', -5); else add('Direct', +4);
    const mean = MEAN_SPEED[planet];
    if (mean) {
      if (Math.abs(p.speed) > mean) add('Swift in motion', +2); else add('Slow in motion', -2);
    }
  } else if (planet === 'Moon') {
    if (Math.abs(p.speed) > MEAN_SPEED.Moon) add('Swift in motion', +2); else add('Slow in motion', -2);
  }
  if (planet === 'Moon') {
    // increasing in light (waxing) when 0–180° ahead of the Sun
    const elong = norm360(p.lon - sun.lon);
    if (elong < 180) add('Increasing in light', +2); else add('Decreasing in light', -2);
  }

  // Combustion / cazimi / under the beams (not for the Sun itself)
  if (planet !== 'Sun' && planet !== 'NorthNode' && planet !== 'SouthNode' && planet !== 'Fortune') {
    const fromSun = Math.min(norm360(p.lon - sun.lon), norm360(sun.lon - p.lon));
    if (fromSun <= SOLAR.cazimi) add('Cazimi (heart of the Sun)', +5);
    // Lilly: combust "when in the same Signe where the Sun is in" and within 8°30'.
    else if (fromSun <= SOLAR.combust && signOf(p.lon).index === signOf(sun.lon).index) add('Combust', -5);
    else if (fromSun <= SOLAR.underBeams) add('Under the Sun’s beams', -4);
    else add('Free from combustion & the Sun’s beams', +5);
  }

  // Oriental (rising before the Sun) or occidental (setting after him)
  if (ORIENTALITY[planet]) {
    const before = norm360(sun.lon - p.lon) < 180; // behind the Sun in the zodiac, so up before him
    const good = ORIENTALITY[planet] === (before ? 'oriental' : 'occidental');
    add(before ? 'Oriental of the Sun' : 'Occidental of the Sun', good ? +2 : -2);
  }

  // Partile (same whole degree) aspects to the fortunes, the infortunes and the nodes
  if (planet !== 'Fortune') for (const [other, scores] of Object.entries(PARTILE)) {
    const o = chart.planets[other];
    if (!o || other === planet || NODES.has(other) && NODES.has(planet)) continue;
    const apart = Math.abs(((p.lon - o.lon + 540) % 360) - 180);
    if (Math.floor(p.lon % 30) !== Math.floor(o.lon % 30)) continue;
    for (const [angle, score] of scores) if (Math.abs(apart - angle) < 1) add(`Partile ${ASPECT_WORD[angle]} ${LABEL[other] || other}`, score);
  }

  // Besieged: between the bodies of Saturn and Mars, with no other planet between
  if (!['Saturn', 'Mars', 'NorthNode', 'SouthNode', 'Fortune'].includes(planet)) {
    const { Saturn: sa, Mars: ma } = chart.planets;
    if (sa && ma) {
      const [from, to] = norm360(p.lon - sa.lon) < norm360(p.lon - ma.lon) ? [sa, ma] : [ma, sa];
      const span = norm360(to.lon - from.lon);
      const inside = q => norm360(q.lon - from.lon) < span;
      const alone = !['Sun', 'Moon', 'Mercury', 'Venus', 'Jupiter'].some(q => q !== planet && chart.planets[q] && inside(chart.planets[q]));
      if (span <= 30 && inside(p) && alone) add('Besieged by Saturn & Mars', -5);
    }
  }

  // Fixed-star conjunctions (Lilly's three table stars), at the chart's own date
  for (const star of FIXED_STARS) {
    const orb = star.name.includes('Algol') ? 5 : 2, at = starLongitude(star, chart.date);
    if (Math.min(norm360(p.lon - at), norm360(at - p.lon)) <= orb)
      add(`Conjunct ${star.name}`, star.score);
  }

  const total = rows.reduce((a, r) => a + r.score, 0);
  return { rows, total };
}

// Mean daily motion (degrees/day) for the swift/slow test, as Lilly prints it:
// Saturn 2'1", Jupiter 4'59", Mars 31'27", Venus and Mercury 59'8" (the Sun's
// own mean motion, which they share), Moon 13°10'36".
const MEAN_SPEED = { Saturn: 0.0336, Jupiter: 0.0831, Mars: 0.5242, Venus: 0.9856, Mercury: 0.9856, Moon: 13.1767 };

// Lilly, Christian Astrology p.115: the rest of his table of fortitudes and debilities.
const ORIENTALITY = { Saturn: 'oriental', Jupiter: 'oriental', Mars: 'oriental', Venus: 'occidental', Mercury: 'occidental' };
const NODES = new Set(['NorthNode', 'SouthNode']);
const PARTILE = {
  Jupiter: [[0, +5], [120, +4], [60, +3]], Venus: [[0, +5], [120, +4], [60, +3]],
  Saturn: [[0, -5], [180, -4], [90, -3]], Mars: [[0, -5], [180, -4], [90, -3]],
  NorthNode: [[0, +4]], SouthNode: [[0, -4]],
};
const ASPECT_WORD = { 0: 'conjunction with', 60: 'sextile to', 90: 'square to', 120: 'trine to', 180: 'opposition to' };
const LABEL = { NorthNode: 'the North Node', SouthNode: 'the South Node' };

function ordinal(n) {
  return { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th', 7: '7th', 8: '8th', 9: '9th', 10: '10th', 11: '11th', 12: '12th' }[n];
}

// --- Derived score domain for the essential-dignity score bar (dataviz §3.6) --
// The theoretical [min, max] of an essential-dignity total, summed straight from
// Lilly's own point table so the bar's endpoints are never guessed. Max = every
// positive dignity (domicile+exaltation+triplicity+term+face); min = the two
// debilities of place (detriment+fall). Peregrine (−5) falls inside the range.
export function dignityScoreDomain() {
  const S = DIGNITY_SCORES;
  const max = S.domicile + S.exaltation + S.triplicity + S.term + S.face;
  const min = S.detriment + S.fall;
  return [min, max];
}

// --- The five dignity rulers at a longitude (for reception tests) ---
export function dignityRulersAt(lon, isDay) {
  const s = signOf(lon), si = s.index, d = s.degInSign;
  const tri = TRIPLICITY_BY_SIGN[si];
  return {
    domicile: DOMICILE[si],
    exaltation: EXALT_BY_SIGN[si] ? EXALT_BY_SIGN[si].planet : null,
    triplicity: isDay ? tri.day : tri.night,
    term: termRulerAt(si, d),
    face: faceRulerAt(si, d)
  };
}

// --- Almuten of a degree: the planet with most essential dignity there ---
export function almuten(lon, isDay) {
  const scores = {};
  for (const planet of ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon']) {
    const ed = essentialDignity(planet, lon, isDay);
    scores[planet] = ed.rows.filter(r => r.score > 0).reduce((a, r) => a + r.score, 0);
  }
  let best = null, bestScore = -1;
  for (const [p, sc] of Object.entries(scores)) if (sc > bestScore) { bestScore = sc; best = p; }
  return { planet: best, score: bestScore, all: scores };
}
