// tunnel.js — a year as a passage. Time runs ahead of you. Round the wall are
// the twelve signs, so a strand's direction is the planet's real place in the
// zodiac: it corkscrews as the planet moves, and loops back when it does.
// Distance from the middle is Lilly's score, wide for strong, close for weak.
// The wall is ruled in ink with a thin wash for each sign, and a strand is
// inked in the tint of the place it is passing through.
import { createStage, THREE, lineFrom, cssColor } from './stage.js';
import { lonColor, signColor, INK, mix } from '../../core/hue.js';
import { engraved } from './ink.js';
import { SIGN_GLYPHS, PLANET_GLYPHS, MODERN_GLYPHS, SIGNS } from '../../core/astro.js';
export const STEP = .078; const D = Math.PI / 180, GL = { ...PLANET_GLYPHS, ...MODERN_GLYPHS };
export const radius = s => 1.08 + Math.max(-5, Math.min(9, s)) * .085;
const at = (lon, r, z, v = new THREE.Vector3()) => v.set(-Math.cos(lon * D) * r, Math.sin(lon * D) * r, z); // Aries at the left, counted as on a chart
export function buildTunnel(host, m, { onDay, onPick, hidden = new Set() } = {}) {
  const st = createStage(host, { fov: 68, dist: 1.5, min: .5, max: 26, yaw: 0, pitch: .04, touchAll: true, wheel: true, label: 'A year as a tunnel of planet strands. Up and down keys move through time, left and right turn.' }), { scene, small } = st;
  const SQ = .42; // seen from outside, the year is closed up like a spyglass
  { const add = st.label.bind(st); st.label = o => add({ ...o, pos: v => { const p = o.pos(v); if (p && st.outside) p.z *= SQ; return p; } }); }
  const page = cssColor('--ui-canvas', '#efe3c8'), ink = cssColor('--ui-ink', '#24170e'), night = document.documentElement.dataset.uiTheme === 'midnight', strand = lon => night ? lonColor(lon) : mix(lonColor(lon), ink, .32);
  scene.fog = new THREE.FogExp2(page, .17);
  const z = i => -i * STEP, strands = {};
  // wall: twelve coloured strips, sign lines, month rings
  { const pos = [], col = [], idx = [], c = new THREE.Color(), v = new THREE.Vector3(); let k = 0; for (let s = 0; s < 12; s++) for (let j = 0; j < 3; j++) { c.set(mix(signColor(s), page, night ? .72 : .5)); for (const [l, i] of [[s * 30 + j * 10, 0], [s * 30 + j * 10 + 10, 0], [s * 30 + j * 10, m.n], [s * 30 + j * 10 + 10, m.n]]) { at(l, 2.42, z(i), v); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const wallMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .8, depthWrite: false })); wallMesh.renderOrder = -2; scene.add(wallMesh); st.wall = wallMesh; }
  const wall = []; for (let s = 0; s < 12; s++) for (let i = 0; i < m.n; i += 12) { const a = at(s * 30, 2.25, z(i)), b = at(s * 30, 2.25, z(Math.min(m.n, i + 12))); wall.push(a.x, a.y, a.z, b.x, b.y, b.z); }
  for (const { i } of m.months) { for (let a = 0; a < 360; a += 6) { const p = at(a, 2.25, z(i)), q = at(a + 6, 2.25, z(i)); wall.push(p.x, p.y, p.z, q.x, q.y, q.z); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: .62 })));
  m.months.forEach(({ i, mid }, k) => st.label({ html: `<small>${mid.toLocaleDateString(undefined, { month: 'short', ...(mid.getUTCMonth() === 0 ? { year: 'numeric' } : {}), timeZone: 'UTC' })}</small>`, cls: 'is-month', note: () => { const a = m.dates[Math.min(m.n - 1, i)], b = m.months[k + 1] ? m.dates[m.months[k + 1].i] : m.dates[m.n - 1], ev = m.events.filter(e => e.date >= a && e.date < b && e.type !== 'phase').map(e => `${e.body && e.type !== 'eclipse' ? e.body + ' ' : ''}${e.text}`); return { title: mid.toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' }), text: ev.length ? `${ev.slice(0, 4).join('. ')}${ev.length > 4 ? `, and ${ev.length - 4} more` : ''}.` : 'No planet changes sign or turns this month.' }; }, pos: v => { const d = st.state.tz - z(i); return (st.outside || d > -1.2 && d < 9) ? v.set(0, 2.42, z(i)) : null; }, onClick: () => api.go(i) }));
  for (let s = 0; s < 12; s++) st.label({ html: SIGN_GLYPHS[s], cls: 'is-sign', color: ink, title: SIGNS[s], pos: v => st.outside ? null : at(s * 30 + 15, 2.12, st.state.tz - 2.3, v) });
  // strands
  const tube = (pts, cols, r) => { // a light three-sided tube
    const pos = [], col = [], idx = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < pts.length; i++) { T.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); N.crossVectors(T, up); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize(); B.crossVectors(T, N); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.cos(a) * r, y = Math.sin(a) * r; pos.push(pts[i].x + N.x * x + B.x * y, pts[i].y + N.y * x + B.y * y, pts[i].z + N.z * x + B.z * y); const f = k === 0 ? 1 : k === 2 ? .55 : .8; col.push(cols[i][0] * f, cols[i][1] * f, cols[i][2] * f); if (i) { const a0 = (i - 1) * 4 + k, a1 = (i - 1) * 4 + (k + 1) % 4; idx.push(a0, a0 + 4, a1, a1, a0 + 4, a1 + 4); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  };
  const point = (b, i, v = new THREE.Vector3()) => { const q = m.bodies[b], j = Math.max(0, Math.min(m.n - 1, Math.floor(i))), k = Math.min(m.n - 1, j + 1), f = i - j, d = ((q.lon[k] - q.lon[j] + 540) % 360) - 180; return at(q.lon[j] + d * f, radius(q.smooth[j] + (q.smooth[k] - q.smooth[j]) * f), z(i), v); };
  for (const b of Object.keys(m.bodies)) {
    const c = new THREE.Color(), g = new THREE.Group(), sub = b === 'Moon' ? 4 : small ? 1 : 2, pts = [], cols = [];
    for (let i = 0; i <= (m.n - 1) * sub; i++) { pts.push(point(b, i / sub)); c.set(strand(Math.round(m.bodies[b].lon[Math.floor(i / sub)]))); cols.push([c.r, c.g, c.b]); }
    g.add(new THREE.Mesh(tube(pts, cols, b === 'Moon' ? .011 : b === 'Sun' ? .034 : .025), new THREE.MeshBasicMaterial({ vertexColors: true })));
    const bead = new THREE.Group(); bead.add(new THREE.Mesh(new THREE.SphereGeometry(b === 'Sun' ? .13 : .105, 24, 16), engraved({ paper: night ? '#eadfc8' : page, ink: INK, lines: 10 }))); g.add(bead); scene.add(g);
    strands[b] = { g, bead, on: true, lab: st.label({ html: GL[b], cls: 'is-planet', title: b, onClick: () => onPick?.(b), pos: v => strands[b].on ? v.copy(bead.position) : null }) };
  }
  // lamps along the floor for new and full moons; bright gates for eclipses; stars for stations
  const lampG = new THREE.CircleGeometry(.1, 20), ringG = new THREE.RingGeometry(.1, .115, 20), frac = d => (d - (m.t0 + 432e5)) / 864e5;
  for (const e of m.events) { const i = frac(e.date);
    if (e.type === 'phase' && e.quarter % 2 === 0) { const o = new THREE.Mesh(e.quarter === 2 ? lampG : ringG, new THREE.MeshBasicMaterial({ color: e.quarter === 2 ? night ? '#eadfc8' : '#f6ecd5' : ink, side: THREE.DoubleSide })); o.position.set(0, -2.12, z(i)); scene.add(o); }
    else if (e.type === 'eclipse') { const o = new THREE.Mesh(new THREE.RingGeometry(2.27, 2.36, 72), new THREE.MeshBasicMaterial({ color: e.body === 'Sun' ? cssColor('--ui-danger', '#98291b') : ink, side: THREE.DoubleSide, transparent: true, opacity: .8 })); o.position.z = z(i); scene.add(o); }
    else if (e.type === 'station') { const s = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 6, 24), new THREE.MeshBasicMaterial({ color: ink })); s.position.copy(point(e.body, Math.max(0, Math.min(m.n - 1, i)))); strands[e.body].g.add(s); } }
  const today = frac(Date.now()); if (today >= 0 && today < m.n) { const o = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.25, 72), new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide })); o.position.z = z(today); scene.add(o); st.label({ html: '<small>Today</small>', cls: 'is-month is-today', pos: v => { const d = st.state.tz - z(today); return st.outside || d > -1 && d < 7 ? v.set(0, st.outside ? -2.66 : 2.08, z(today)) : null; } }); }
  // rails: a birth's planets, straight down the wall
  const rails = new THREE.Group(); scene.add(rails); const railLabels = [];
  let day = 0, play = 0;
  const api = Object.assign(st, { strands,
    go(i, now = false) { day = Math.max(0, Math.min(m.n - 1, i)); if (st.outside) st.poke(3); else st.look({ tz: z(day) }, now); },
    get day() { return day; },
    show(b, on) { strands[b].on = on; strands[b].g.visible = on; st.poke(2); },
    play(v) { play = v; st.poke(); },
    stand(out) { st.outside = out; scene.scale.z = out ? SQ : 1; scene.fog.density = out ? .004 : .17; st.wall.material.opacity = out ? .3 : .8; for (const b in strands) { const k = out ? 1.7 : 1; strands[b].bead.scale.set(k, k, out ? k / SQ : 1); }
      const mid = z(m.n * .47) * SQ; st.camera.fov = out ? 38 : 68; st.camera.updateProjectionMatrix(); if (out) st.look(st.camera.aspect < 1 ? { yaw: .42, pitch: .8, dist: 20, tz: mid } : { yaw: .98, pitch: .34, dist: 15.5, tz: mid }); else st.look({ yaw: 0, pitch: .04, dist: 1.5, tz: z(day) }); st.poke(4); },
    setRails(list) { rails.clear(); for (const l of railLabels) l.b.remove(); railLabels.length = 0; for (const [b, lon] of list || []) { const color = ink; rails.add(lineFrom([at(lon, 2.2, 0), at(lon, 2.2, z(m.n))], color, .95)); railLabels.push(st.label({ html: `<small>your ${GL[b]}</small>`, color, cls: 'is-house is-rail', pos: v => st.outside ? null : at(lon, 1.98, st.state.tz - 1.7, v) })); } st.poke(3); },
  });
  let told = -1;
  st.onFrame = (t, dt) => {
    let busy = false; if (play && !st.outside) { day = Math.min(m.n - 1, day + dt / 1000 * play); st.goal.tz = z(day); busy = true; if (day >= m.n - 1) { play = 0; api.onEnd?.(); } }
    const here = st.outside ? day : -st.state.tz / STEP; for (const b in strands) { const q = strands[b], j = Math.max(0, Math.min(m.n - 1, here)), h = lonColor(m.bodies[b].lon[Math.round(j)]); point(b, j, q.bead.position); if (q.h !== h) { q.h = h; q.bead.children[0].material.uniforms.uTint.value.set(h).convertLinearToSRGB(); q.lab.b.style.setProperty('--c', INK); } }
    const d = Math.round(day); if (d !== told) { told = d; onDay?.(d); } return busy;
  };
  const move = d => { play = 0; api.onStop?.(); api.go(day + d); };
  st.onWheel = e => { if (st.outside) return false; move(e.deltaY * .06); return true; };
  st.onDrag = (dx, dy) => { if (st.outside) return false; if (Math.abs(dy) > Math.abs(dx)) { move(-dy * .16); return true; } return false; };
  st.onKey = e => { const k = { ArrowUp: 1, ArrowDown: -1, PageUp: 30, PageDown: -30, Home: -999, End: 999 }[e.key]; if (!k || st.outside) return false; move(k); return true; };
  st.view.reset = () => api.stand(!!st.outside); st.spin(0); return api;
}
