// ============================================================================
//  chart.js — the flat chart wheel, drawn as an SVG with no libraries.
//  The Ascendant is on the left and longitude runs counter-clockwise. The ring
//  is a painter's color circle, one color to a sign (core/hue.js), and every
//  planet takes the color of the place it stands in. Lines between planets run
//  from one planet's color to the other's: solid for the easy angles, dotted
//  for the hard ones, so the difference never rests on color alone. Below the
//  horizon the field is veiled, as the ground hides that half of the sky.
//  Styles travel inside the drawing, so a saved copy looks the same.
// ============================================================================
import { norm360, SIGN_GLYPHS, PLANET_GLYPHS, signOf } from './astro.js';
import { CHART_PAINT } from './viz/chart-palette.js';
import { signColor, lonColor, inkOn } from './hue.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

// Element colours by traditional nature.
const PLANET_CLASS = {
  Sun: 'lum', Moon: 'lum', Jupiter: 'benefic', Venus: 'benefic',
  Saturn: 'malefic', Mars: 'malefic', Mercury: 'neutral',
  NorthNode: 'point', SouthNode: 'point', Fortune: 'point'
};
// size of each disc, as a share of the wheel
const DISC = { Sun: .037, Moon: .035, Jupiter: .031, Saturn: .029, Venus: .028, Mars: .027, Mercury: .025, NorthNode: .017, SouthNode: .017, Fortune: .017 };
const ASPECT_CLASS = { Conjunction: 'asp-conj', Sextile: 'asp-soft', Trine: 'asp-soft', Square: 'asp-hard', Opposition: 'asp-hard' };

// The wheel's own stylesheet. Colours that follow the page's light or dark mode
// come from its variables, with plain values for a copy opened on its own.
const FONT = "var(--sans, 'Ysabeau', 'Gill Sans', 'Optima', 'Astro', sans-serif)";
const WHEEL_STYLE = `
.chart-wheel{display:block;margin:0 auto;overflow:visible}
.chart-wheel text{font-family:${FONT}}
.chart-wheel .veil{fill:var(--chart-bg,#fbfbf9);opacity:.5}
.chart-wheel .deg-tick{stroke:var(--chart-ink,#17171a);stroke-width:1;opacity:.28}
.chart-wheel .deg-tick.t10{opacity:.6}
.chart-wheel .sign-seg{stroke:var(--chart-bg,#fbfbf9);stroke-width:2}
.chart-wheel .cusp{stroke:var(--chart-ink,#17171a);stroke-width:1;opacity:.2}
.chart-wheel .cusp-angle{stroke:var(--chart-ink,#17171a);stroke-width:1.5;opacity:.85}
.chart-wheel .house-num{fill:var(--chart-muted,#5e5c58)}
.chart-wheel .angle-tri{fill:var(--chart-ink,#17171a);stroke:none}
.chart-wheel .angle-label{fill:var(--chart-ink,#17171a);font-weight:600}
.chart-wheel .planet-leader{fill:none;stroke:var(--chart-ink,#17171a);stroke-width:1;opacity:.45}
.chart-wheel .planet-disc{stroke:var(--chart-bg,#fbfbf9);stroke-width:2.5}
.chart-wheel .planet-deg{fill:var(--chart-ink,#17171a);paint-order:stroke;stroke:var(--chart-bg,#fbfbf9);stroke-width:3.5;stroke-linejoin:round;stroke-opacity:.75}
.chart-wheel .planet:focus-visible{outline:none}
.chart-wheel .planet:focus-visible .planet-disc{stroke:var(--chart-ink,#17171a)}
.chart-wheel .aspect-line{fill:none;stroke-linecap:round}
.chart-wheel .aspect-line.asp-hard{stroke-dasharray:.1 6.5}
.chart-wheel .asp-conj-bracket{fill:none;stroke:var(--chart-ink,#17171a);stroke-width:1.4;opacity:.6;stroke-linecap:round}
.chart-wheel[data-density="mini"] .planet-deg{display:none}`;

// Map an ecliptic longitude to an (x,y) on a circle of radius r, with the
// Ascendant fixed at the 9-o'clock (left) position and longitude increasing CCW.
function pt(lon, ascLon, cx, cy, r) {
  const a = (180 + (lon - ascLon)) * Math.PI / 180; // radians
  return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
}

// Cluster-fan: spread the display longitudes of tightly packed planets so their
// glyphs never overlap, while the leader still points at the TRUE longitude.
// Pure function of the {name, lon} list — no DOM, deterministic, testable.
function fanDisplayLongitudes(entries, { gap = 10, step = 10, minFan = 10 } = {}) {
  const map = new Map();
  if (!entries.length) return map;
  const sorted = entries.map(e => ({ name: e.name, lon: norm360(e.lon) })).sort((a, b) => a.lon - b.lon);
  // group where the gap to the previous body is under `gap` degrees
  const clusters = [];
  let cur = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].lon - sorted[i - 1].lon < gap) cur.push(sorted[i]);
    else { clusters.push(cur); cur = [sorted[i]]; }
  }
  clusters.push(cur);
  // stitch the wrap-around seam (last cluster adjacent to the first across 0°)
  if (clusters.length > 1) {
    const first = clusters[0], last = clusters[clusters.length - 1];
    if ((first[0].lon + 360 - last[last.length - 1].lon) < gap) {
      clusters[0] = last.concat(first);
      clusters.pop();
    }
  }
  for (const cl of clusters) {
    const n = cl.length;
    if (n === 1) { map.set(cl[0].name, cl[0].lon); continue; }
    const base = cl[0].lon;
    const un = cl.map(e => { let d = e.lon - base; if (d < -180) d += 360; if (d > 180) d -= 360; return d; });
    const mid = (Math.min(...un) + Math.max(...un)) / 2;
    const span = Math.max(minFan, n * step);
    // fan monotonically in longitude order, centred on the cluster midpoint
    const order = un.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
    order.forEach((ci, k) => {
      const disp = mid - span / 2 + span * (k / (n - 1));
      map.set(cl[ci].name, norm360(base + disp));
    });
  }
  return map;
}

export const CHARTS = new Map(); let chartCount = 0;
// chart: object from castChart(). aspects: array from allAspects(). options.
export function renderChart(container, chart, aspects = [], opts = {}) {
  const size = opts.size || 560;
  const cx = size / 2, cy = size / 2;
  const rOuter = size * 0.462;    // the color ring, outer edge
  const rZodInner = size * 0.392; // its inner edge
  const rHouse = size * 0.381;    // the field of the sky
  const rPlanet = size * 0.327;   // planet discs (the fan handles crowding)
  const rAspect = size * 0.262;   // aspect lines end inside this
  const rHouseNum = size * 0.075;
  const ascLon = chart.asc;

  const density = size >= 480 ? 'full' : size >= 380 ? 'compact' : 'mini';
  // On a phone the drawing shrinks, so its lettering and discs are drawn larger.
  const room = container.clientWidth || (typeof innerWidth === 'number' ? innerWidth - 56 : size), z = Math.min(1.75, Math.max(1, size / Math.max(200, room)));
  const showMinutes = density === 'full' && z < 1.2;
  const showDeg = density !== 'mini';
  const signFs = (size * 0.042 * z ** .5).toFixed(1);
  const degFs = (Math.max(10, size * 0.021) * z).toFixed(1);
  const houseNumFs = (Math.max(10.5, size * 0.022) * z).toFixed(1);
  const angleFs = (Math.max(10.5, size * 0.022) * z).toFixed(1);

  // Dynamic root aria-label (D4): names the ascendant, counts, and the affordance.
  const nPlanets = Object.keys(chart.planets || {}).filter(n => chart.planets[n]).length;
  const rootLabel = `Chart wheel: ${signOf(chart.asc).name} rising; ${nPlanets} planets, ${aspects.length} aspects. ${chart.system} houses. ${chart.houseWarning || ''} Interactive — planets are buttons.`;
  const svg = el('svg', {
    viewBox: `0 0 ${size} ${size}`, class: 'chart-wheel', role: 'img',
    'data-density': density, 'aria-label': rootLabel
  });
  svg.style.width = '100%'; svg.style.maxWidth = size + 'px'; svg.style.height = 'auto';

  // embedded stylesheet — makes the wheel self-styled (page + export)
  const style = el('style');
  style.textContent = WHEEL_STYLE;
  svg.appendChild(style);
  svg.appendChild(el('rect', { width: size, height: size, fill: CHART_PAINT.background, 'data-chart-background': '' }));
  const description = el('desc'); description.textContent = 'Calculated longitudes and leader lines determine placement. The colors name the signs; the sizes of the discs are not to scale.'; svg.appendChild(description);
  const defs = el('defs'), uid = `w${chartCount + 1}`; svg.appendChild(defs);

  // The rotor (D4): everything that turns under wheel-rotate lives here; the four
  // ASC/MC/DSC/IC angle *labels* stay outside as the fixed cardinal frame. The
  // group carries no transform, so the rendered figure is byte-identical at rest.
  const rotor = el('g', { class: 'wheel-rotor', 'data-rot': '' });
  svg.appendChild(rotor);
  const paint = node => rotor.appendChild(node);

  // small arc helper: sampled points of the short arc between two longitudes
  const arcPts = (lonA, lonB, r) => {
    let d = ((lonB - lonA + 540) % 360) - 180;
    const steps = Math.max(2, Math.ceil(Math.abs(d) / 3));
    const out = [];
    for (let i = 0; i <= steps; i++) out.push(pt(lonA + d * (i / steps), ascLon, cx, cy, r));
    return out;
  };
  const ptsAttr = arr => arr.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

  // --- the field: the color circle again, fading to nothing at the center ---
  const sector = (l0, l1, r0, r1) => `M${arcPts(l0, l1, r1).map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}L${arcPts(l1, l0, r0).map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}Z`;
  const fade = el('radialGradient', { id: uid + 'f' });
  for (const [o, a] of [[0, 1], [.45, .84], [.8, .42], [1, .12]]) { const st = el('stop', { offset: o, 'stop-opacity': a }); st.style.stopColor = 'var(--chart-bg,#fbfbf9)'; fade.appendChild(st); }
  defs.appendChild(fade);
  const field = el('g', { class: 'elem-wash', 'data-chart-decoration': '' });
  for (let i = 0; i < 90; i++) field.appendChild(el('path', { d: sector(i * 4 - .2, i * 4 + 4.2, .5, rHouse), fill: lonColor(i * 4 + 2) }));
  field.appendChild(el('circle', { cx, cy, r: rHouse + 1, fill: `url(#${uid}f)` }));
  paint(field);
  // the half below the horizon is veiled (Ascendant to Descendant, through the IC)
  { const p = arcPts(ascLon, ascLon + 179.99, rHouse).map(q => q.map(v => v.toFixed(1)).join(' ')); paint(el('path', { d: `M${p.join('L')}Z`, class: 'veil' })); }

  // --- the ring: twelve signs, twelve colors ---
  for (let s = 0; s < 12; s++) {
    paint(el('path', { d: sector(s * 30, s * 30 + 30, rZodInner, rOuter), fill: signColor(s), class: 'sign-seg' }));
    const [gx, gy] = pt(s * 30 + 15, ascLon, cx, cy, (rZodInner + rOuter) / 2);
    const g = el('text', { x: gx, y: gy, class: 'sign-glyph', 'font-size': signFs, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: inkOn(signColor(s)) });
    g.textContent = SIGN_GLYPHS[s];
    paint(g);
  }
  if (density !== 'mini') for (let d = 0; d < 360; d += density === 'full' ? 2 : 10) {
    const ten = d % 10 === 0, [x1, y1] = pt(d, ascLon, cx, cy, rHouse), [x2, y2] = pt(d, ascLon, cx, cy, rHouse - (ten ? 7 : 3));
    paint(el('line', { x1, y1, x2, y2, class: `deg-tick${ten ? ' t10' : ''}` }));
  }

  // --- house cusps (lines now; numbers drawn later, atop the aspect lines) ---
  const houseNums = [];
  for (let h = 1; h <= 12; h++) {
    const lon = chart.cusps[h];
    const [x1, y1] = pt(lon, ascLon, cx, cy, rHouseNum);
    const [x2, y2] = pt(lon, ascLon, cx, cy, rHouse);
    const angular = (h === 1 || h === 4 || h === 7 || h === 10);
    // cusp + a parallel 8px transparent hit-stroke, grouped & stamped (D4)
    const cuspG = el('g', { class: 'cusp-group', 'data-el': `cusp-${h}` });
    cuspG.appendChild(el('line', { x1, y1, x2, y2, class: 'cusp-hit', stroke: 'transparent', 'stroke-width': 8 }));
    cuspG.appendChild(el('line', { x1, y1, x2, y2, class: angular ? 'cusp-angle' : 'cusp' }));
    paint(cuspG);
    const next = chart.cusps[h === 12 ? 1 : h + 1];
    const mid = lon + norm360(next - lon) / 2;
    const [nx, ny] = pt(mid, ascLon, cx, cy, rHouseNum + 14);
    houseNums.push([h, nx, ny]);
  }

  // --- planet display longitudes via the cluster fan ---
  const order = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'NorthNode', 'SouthNode', 'Fortune'];
  const present = order.filter(n => chart.planets[n]).map(n => ({ name: n, lon: chart.planets[n].lon }));
  const gap = 10 * z ** .6, fan = fanDisplayLongitudes(present, { gap, step: gap, minFan: gap });

  // --- aspect lines (behind planets); conjunctions as arc brackets ---
  const aspectGroup = el('g', { class: 'aspects' });
  for (const a of aspects) {
    const pa = chart.planets[a.from], pb = chart.planets[a.to];
    if (!pa || !pb) continue;
    if (a.aspect === 'Conjunction') {
      // a small arc bracket spanning the two glyphs' DISPLAY longitudes
      const la = fan.get(a.from) ?? pa.lon, lb = fan.get(a.to) ?? pb.lon;
      const cg = el('g', { class: 'asp-conj-group', 'data-el': `aspect-${a.from}-${a.to}-Conjunction`, 'data-pair': `${a.from},${a.to}` });
      const bracketPoints = ptsAttr(arcPts(la, lb, rAspect));
      const bracket = el('polyline', { points: bracketPoints, class: 'asp-conj-bracket' }); cg.appendChild(bracket);
      for (const lon of [la, lb]) { // bracket feet
        const [fx1, fy1] = pt(lon, ascLon, cx, cy, rAspect);
        const [fx2, fy2] = pt(lon, ascLon, cx, cy, rAspect + 5);
        const foot = el('line', { x1: fx1, y1: fy1, x2: fx2, y2: fy2, class: 'asp-conj-bracket' }); cg.appendChild(foot);
      }
      aspectGroup.appendChild(cg);
      continue;
    }
    const [x1, y1] = pt(pa.lon, ascLon, cx, cy, rAspect);
    const [x2, y2] = pt(pb.lon, ascLon, cx, cy, rAspect);
    const gid = `${uid}a${defs.childNodes.length}`, grad = el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1, y1, x2, y2 });
    grad.append(el('stop', { offset: 0, 'stop-color': lonColor(pa.lon) }), el('stop', { offset: 1, 'stop-color': lonColor(pb.lon) })); defs.appendChild(grad);
    const hard = ASPECT_CLASS[a.aspect] === 'asp-hard', orb = typeof a.orb === 'number' ? a.orb : 3, k = size / 560;
    // a path a hair off straight, so a level line still has a box for its gradient
    const line = el('path', { d: `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${(y2 + .01).toFixed(2)}`, class: `aspect-line ${ASPECT_CLASS[a.aspect] || ''} ${a.applying ? 'applying' : 'separating'}`, 'data-el': `aspect-${a.from}-${a.to}-${a.aspect}`, 'data-pair': `${a.from},${a.to}`, stroke: `url(#${gid})` });
    line.style.strokeWidth = ((orb <= 1 ? 4 : orb <= 3 ? 2.8 : 1.6) * (hard ? 1.05 : 1) * k).toFixed(2) + 'px';
    line.style.opacity = a.applying === false ? .7 : 1;
    aspectGroup.appendChild(line);
  }
  paint(aspectGroup);

  // --- house numbers (on top of the aspect lines, so they stay legible) ---
  for (const [h, nx, ny] of houseNums) {
    const t = el('text', { x: nx, y: ny, class: 'house-num', 'font-size': houseNumFs, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    t.textContent = h;
    paint(t);
  }

  // --- angle marks (ASC / MC / DSC / IC): gold tick-triangle + small-caps label ---
  const angleMarks = [['ASC', chart.asc], ['DSC', chart.desc], ['MC', chart.mc], ['IC', chart.ic]];
  for (const [lbl, lon] of angleMarks) {
    const apex = pt(lon, ascLon, cx, cy, rOuter + 1);
    const bl = pt(lon - 1.1, ascLon, cx, cy, rOuter + 7);
    const br = pt(lon + 1.1, ascLon, cx, cy, rOuter + 7);
    // triangles + arc rotate with the rotor; the labels stay outside as the
    // fixed cardinal frame (D4: "ASC/MC labels stay outside").
    paint(el('polygon', { points: ptsAttr([apex, bl, br]), class: 'angle-tri' }));
    const [x, y] = pt(lon, ascLon, cx, cy, rOuter + size * .0268 * z ** .3);
    const t = el('text', { x, y, class: 'angle-label', 'font-size': angleFs, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    t.textContent = lbl;
    svg.appendChild(t);
  }

  // --- planets (angular fan instead of the old radius nudge) ---
  for (const name of order) {
    const p = chart.planets[name];
    if (!p) continue;
    const dispLon = fan.get(name) ?? p.lon;
    const isPoint = PLANET_CLASS[name] === 'point';
    const glyphR = size * (DISC[name] || .02) * z ** .55;
    // 2-segment leader: TRUE-lon tick on the house ring → elbow → glyph at display-lon
    const P1 = pt(p.lon, ascLon, cx, cy, rHouse);
    const P2 = pt(p.lon, ascLon, cx, cy, rPlanet + glyphR);
    const P3 = pt(dispLon, ascLon, cx, cy, rPlanet + glyphR);
    paint(el('polyline', { points: ptsAttr([P1, P2, P3]), class: 'planet-leader' }));

    const [x, y] = pt(dispLon, ascLon, cx, cy, rPlanet);
    const sLbl = signOf(p.lon);
    const g = el('g', {
      class: `planet ${PLANET_CLASS[name] || ''}`,
      'data-el': `planet-${name}`, 'data-lon': p.lon.toFixed(2),
      tabindex: '0', role: 'button',
      'aria-label': `${name} ${Math.floor(sLbl.degInSign)}° ${sLbl.name}${p.retrograde ? ', retrograde' : ''} — house ${p.house}`
    });
    const hue = lonColor(p.lon);
    g.appendChild(el('circle', { cx: x, cy: y, r: glyphR, fill: hue, class: 'planet-disc' }));
    const glyph = el('text', { x, y, class: 'planet-glyph', 'font-size': (glyphR * 1.22).toFixed(1), 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: inkOn(hue) });
    glyph.textContent = PLANET_GLYPHS[name] || '?';
    g.appendChild(glyph);

    const s = signOf(p.lon);
    if (showDeg) {
      const [lx, ly] = pt(dispLon, ascLon, cx, cy, rPlanet - glyphR - degFs * .82);
      const deg = el('text', { x: lx, y: ly, class: 'planet-deg', 'font-size': degFs, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
      const d = Math.floor(s.degInSign);
      deg.textContent = showMinutes
        ? `${d}°${String(Math.floor((s.degInSign - d) * 60)).padStart(2, '0')}'${p.retrograde ? '℞' : ''}`
        : `${d}°${p.retrograde ? '℞' : ''}`;
      g.appendChild(deg);
    }

    const title = el('title');
    title.textContent = `${name} ${Math.floor(s.degInSign)}° ${s.name}${p.retrograde ? ' retrograde' : ''} — house ${p.house}`;
    g.appendChild(title);
    paint(g);
  }

  container.innerHTML = '';
  if (chart.houseWarning) {
    const warning = el('text', { x: size / 2, y: size - 3, 'text-anchor': 'middle', 'font-size': Math.max(9, size * .019), fill: 'currentColor' });
    warning.textContent = chart.requestedSystem !== chart.system ? `${chart.system} houses · ${chart.requestedSystem} unavailable` : `${chart.system} houses · polar geometry`;
    const title = el('title'); title.textContent = chart.houseWarning; warning.appendChild(title); svg.appendChild(warning);
  }
  // the 3D twin (app/dim.js) looks the numbers up by this id, which survives
  // being copied as text into a figure
  const cid = String(++chartCount); svg.setAttribute('data-cid', cid); CHARTS.set(cid, { chart, aspects }); if (CHARTS.size > 40) CHARTS.delete(CHARTS.keys().next().value);
  container.appendChild(svg);
  return svg;
}
