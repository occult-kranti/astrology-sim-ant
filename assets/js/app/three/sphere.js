// sphere.js — a chart as the thing it is a picture of: the sky round one place.
// Every point is placed by the same numbers the flat wheel uses. The sky group
// is in the equatorial frame and turns once a sidereal day about the pole; the
// ground, the meridian and the houses stay still, as they do for you.
import { createStage, THREE, glow, planetMesh, lineFrom, cssColor, reduced } from './stage.js';
import * as Astronomy from '../../lib/astronomy.js';
import { obliquity, gast, SIGN_GLYPHS, SIGNS, PLANET_GLYPHS, MODERN_GLYPHS, norm360 } from '../../core/astro.js';
import { STARS, FIGURES, CON_NAMES } from '../../core/data/star-field.js';
import { degText } from '../../core/sky-facts.js';

const D = Math.PI / 180, GL = { ...PLANET_GLYPHS, ...MODERN_GLYPHS };
export const eclVec = (lon, lat = 0, r = 1) => new THREE.Vector3(r * Math.cos(lat * D) * Math.cos(lon * D), r * Math.cos(lat * D) * Math.sin(lon * D), r * Math.sin(lat * D));
const ELEM = ['#ff8a70', '#8fcf7a', '#8fc8ff', '#a9a4ff'];
export const ASPECT_COLORS = { Conjunction: '--chart-aspect-conjunction', Sextile: '--chart-aspect-sextile', Square: '--chart-aspect-square', Trine: '--chart-aspect-trine', Opposition: '--chart-aspect-opposition' };
export const localAxes = lat => { const p = lat * D; return { south: new THREE.Vector3(0, Math.cos(p), Math.sin(p)), west: new THREE.Vector3(-1, 0, 0), pole: new THREE.Vector3(0, Math.sin(p), -Math.cos(p)) }; };
// matrix that carries equatorial (x to 0h, z to the pole) into the local frame at sidereal angle th
export function skyMatrix(lat, thDeg, out = new THREE.Matrix4()) {
  const { south, west, pole } = localAxes(lat), c = Math.cos(thDeg * D), s = Math.sin(thDeg * D);
  const X = south.clone().multiplyScalar(c).addScaledVector(west, s), Y = south.clone().multiplyScalar(s).addScaledVector(west, -c);
  return out.makeBasis(X, Y, pole);
}

export function buildSphere(host, chart, aspects = [], { onPick = null, onSign = null, stars = true, houses = true, dist = 4.1, yaw = null, pitch = .32, spin = .035, wheel = false, touchAll = false, minimal = false } = {}) {
  const st = createStage(host, { dist, yaw: 0, pitch, min: 1.8, max: 6, wheel, touchAll, label: `The sky as a globe. Drag to turn it, pinch or use plus and minus to come closer.` }), { scene, small } = st;
  const lat = chart.latitude ?? 0, lon = chart.longitude ?? 0, at0 = new Date(chart.date), eps = obliquity(at0);
  scene.add(new THREE.AmbientLight('#aab2d8', 1.5));
  const sky = new THREE.Group(); sky.matrixAutoUpdate = false; scene.add(sky);
  const ecl = new THREE.Group(); ecl.rotation.x = eps * D; sky.add(ecl);
  const j2000 = new THREE.Group(); sky.add(j2000);
  { const r = Astronomy.Rotation_EQJ_EQD(at0).rot; j2000.matrixAutoUpdate = false; j2000.matrix.set(r[0][0], r[1][0], r[2][0], 0, r[0][1], r[1][1], r[2][1], 0, r[0][2], r[1][2], r[2][2], 0, 0, 0, 0, 1); }

  // --- the starry shell. Only the far half shows from outside, so nothing hides the chart.
  const starGroup = new THREE.Group(); j2000.add(starGroup); const conLabels = [], RS = 2.35;
  const fade = { value: 1 }, far = `uniform float uOut; varying float vF; void side(vec3 p){ vec3 w=(modelMatrix*vec4(p,1.)).xyz; vF=mix(1., smoothstep(-.15,.35,-dot(normalize(w),normalize(cameraPosition+vec3(1e-5)))), uOut); }`;
  if (stars) {
    const n = STARS.length / 4, keep = small ? Math.floor(n * .66) : n, pos = [], cols = [], sz = [], col = new THREE.Color();
    for (let i = 0; i < keep; i++) { const ra = STARS[i * 4] / 20 * D, de = STARS[i * 4 + 1] / 20 * D, m = STARS[i * 4 + 2] / 10, bv = STARS[i * 4 + 3] / 10; pos.push(RS * Math.cos(de) * Math.cos(ra), RS * Math.cos(de) * Math.sin(ra), RS * Math.sin(de)); col.set(bv < 0 ? '#b9ccff' : bv < .6 ? '#f2f4ff' : bv < 1.1 ? '#ffeccb' : '#ffc79b').multiplyScalar(Math.max(.42, 1.2 - m * .16)); cols.push(col.r, col.g, col.b); sz.push(Math.max(1.6, 7.2 - m * 1.35)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(sz, 1));
    starGroup.add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOut: fade, uR: { value: st.renderer.getPixelRatio() } }, vertexShader: `attribute vec3 aCol; attribute float aSize; uniform float uR; varying vec3 vC; ${far} void main(){ side(position); vC=aCol; gl_PointSize=aSize*uR; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec3 vC; varying float vF; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,d)*vF; if(a<.02) discard; gl_FragColor=vec4(vC,a); }` })));
    const seg = [], q = (a, d) => [RS * Math.cos(d / 20 * D) * Math.cos(a / 20 * D), RS * Math.cos(d / 20 * D) * Math.sin(a / 20 * D), RS * Math.sin(d / 20 * D)];
    for (const [id, ls] of FIGURES) { const c = new THREE.Vector3(); for (const l of ls) for (let i = 0; i < l.length; i += 2) { const p = q(l[i], l[i + 1]); c.add(new THREE.Vector3(...p)); if (i) seg.push(...q(l[i - 2], l[i - 1]), ...p); } if (CON_NAMES[id]) conLabels.push([CON_NAMES[id], c.setLength(RS)]); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); const fig = new THREE.LineSegments(f, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOut: fade }, vertexShader: `${far} void main(){ side(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying float vF; void main(){ gl_FragColor=vec4(.44,.53,.86,vF*.3); }` })); fig.name = 'figures'; starGroup.add(fig);
  }

  // --- the zodiac as a brass ring lying in the Sun's path, ticked every degree
  { const pos = [], col = [], idx = [], c = new THREE.Color(), R0 = 1.1, R1 = 1.32; let k = 0;
    for (let s = 0; s < 12; s++) for (let i = 0; i < 10; i++) { for (const [l, r] of [[s * 30 + i * 3, R0], [s * 30 + i * 3 + 3, R0], [s * 30 + i * 3, R1], [s * 30 + i * 3 + 3, R1]]) { const p = eclVec(l, 0, r); pos.push(p.x, p.y, p.z); c.set(ELEM[s % 4]).multiplyScalar(r === R1 ? .5 : .26); col.push(c.r, c.g, c.b); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    ecl.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .9, side: THREE.DoubleSide })));
    const ln = []; const put = (l1, r1, l2, r2) => { const a = eclVec(l1, 0, r1), b = eclVec(l2, 0, r2); ln.push(a.x, a.y, a.z, b.x, b.y, b.z); };
    for (let d = 0; d < 360; d++) { put(d, R0, d, d % 30 === 0 ? R1 : R0 + (d % 10 === 0 ? .05 : d % 5 === 0 ? .034 : .018)); if (d % 3 === 0) { put(d, R0, d + 3, R0); put(d, R1, d + 3, R1); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3)); ecl.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#e0cb95', transparent: true, opacity: .8 })));
  }
  // --- fixed frame: ground, compass, meridian, pole
  const frame = new THREE.Group(); scene.add(frame);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.0, 64), new THREE.MeshBasicMaterial({ color: '#1d3a3a', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); ground.rotation.x = -Math.PI / 2; frame.add(ground);
  const circ = (f, c, o) => frame.add(lineFrom(Array.from({ length: 97 }, (_, i) => f(i / 96 * 2 * Math.PI)), c, o));
  circ(a => new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), '#6fd3b0', .55); circ(a => new THREE.Vector3(0, Math.cos(a), Math.sin(a)), '#9aa3c4', .16);
  { const ax = localAxes(lat); frame.add(lineFrom([ax.pole.clone().multiplyScalar(-1.12), ax.pole.clone().multiplyScalar(1.12)], '#9aa3c4', .3)); const eq = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * 2 * Math.PI; eq.push(ax.south.clone().multiplyScalar(Math.cos(a)).addScaledVector(ax.west, Math.sin(a))); } frame.add(lineFrom(eq, '#7f94ff', .2)); }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshLambertMaterial({ color: '#5fb0a0' })); frame.add(earth);
  for (const [t, x, z] of [['N', 0, -1.07], ['E', 1.07, 0], ['S', 0, 1.07], ['W', -1.07, 0]]) st.label({ html: t, pos: v => v.set(x, 0, z), cls: 'is-house', color: '#6fd3b0' });

  // --- houses: great circles through the north and south points of the horizon
  // for Regiomontanus and Campanus; through the ecliptic poles for the others.
  const houseGroup = new THREE.Group(); scene.add(houseGroup); const houseLabels = [];
  const th0 = norm360(gast(at0) + lon), M = new THREE.Matrix4();
  const eclMat = () => new THREE.Matrix4().multiplyMatrices(sky.matrix, ecl.matrix);
  const setSky = th => { skyMatrix(lat, th, sky.matrix); sky.matrixWorldNeedsUpdate = true; };
  ecl.updateMatrix(); setSky(th0);
  if (houses && chart.cusps) {
    const E = eclMat(), sys = String(chart.system || chart.houseSystem || '').toLowerCase(), local = /regio|campan/.test(sys);
    const L = []; for (let h = 1; h <= 12; h++) { const c = eclVec(chart.cusps[h]).applyMatrix4(E); L.push(c); const ang = h % 3 === 1;
      const pole = local ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 0, 1).applyMatrix4(E), side = c.clone().addScaledVector(pole, -c.dot(pole)); if (side.length() < 1e-3) continue; side.normalize();
      const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; pts.push(pole.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))); } houseGroup.add(lineFrom(pts, ang ? '#ffa28c' : '#8a93b5', ang ? .3 : .1)); houseGroup.add(lineFrom([c.clone().multiplyScalar(.3), c.clone().multiplyScalar(ang ? 1.36 : 1.1)], ang ? '#ffa28c' : '#8a93b5', ang ? .95 : .5));
      const mid = eclVec(chart.cusps[h] + norm360(chart.cusps[h % 12 + 1] - chart.cusps[h]) / 2, 0, .4).applyMatrix4(E); houseLabels.push(st.label({ html: String(h), pos: v => v.copy(mid), cls: 'is-house' })); }
    for (const [t, l] of [['Rising', chart.asc], ['Midheaven', chart.mc]]) if (Number.isFinite(l)) { const p = eclVec(l, 0, 1.47).applyMatrix4(E); houseLabels.push(st.label({ html: `<small>${t}</small>`, pos: v => v.copy(p), cls: 'is-house is-angle' })); }
  }

  // --- signs and planets
  const tmp = new THREE.Vector3(), behind = (p, cam) => !st.state.inside && p.dot(cam) < -.05;
  const eclWorld = base => v => v.copy(base).applyMatrix4(ecl.matrixWorld);
  for (let s = 0; s < 12; s++) { const base = eclVec(s * 30 + 15, 0, 1.225); st.label({ html: SIGN_GLYPHS[s], pos: eclWorld(base), cls: 'is-sign', color: '#fff6e2', title: SIGNS[s], onClick: onSign && (() => onSign(s)) }); }
  const bodies = {}, names = Object.keys(chart.planets).filter(n => chart.planets[n] && GL[n]);
  const lamp = new THREE.DirectionalLight('#fff4e0', 2.6); scene.add(lamp, lamp.target);
  for (const n of names) {
    const color = cssColor(`--chart-body-${{ NorthNode: 'rahu', SouthNode: 'ketu', Fortune: 'earth' }[n] || n.toLowerCase()}`, '#e9bd62'), g = new THREE.Group(), point = /Node|Fortune/.test(n);
    if (point) g.add(new THREE.Mesh(new THREE.OctahedronGeometry(.02), new THREE.MeshBasicMaterial({ color }))); else { g.add(planetMesh(n, { Sun: .078, Moon: .066, Jupiter: .066, Saturn: .052 }[n] || .048, small)); g.add(glow(color, n === 'Sun' ? .5 : .22, n === 'Sun' ? .75 : .4)); }
    ecl.add(g); const line = lineFrom([new THREE.Vector3(), new THREE.Vector3()], color, .3); ecl.add(line);
    bodies[n] = { g, line, color, lab: st.label({ html: `${GL[n]}`, color, cls: point ? 'is-point' : '', title: `${n}, ${degText(chart.planets[n].lon)}`, onClick: onPick && (() => onPick(n)), pos: v => v.copy(g.position).multiplyScalar(1).applyMatrix4(ecl.matrixWorld).addScaledVector(tmp.set(0, 1, 0), .125) }) };
  }
  const asp = new THREE.Group(); ecl.add(asp);
  const place = (planets, list) => {
    for (const n of names) { const p = planets[n], b = bodies[n]; if (!p || !b) continue; b.g.position.copy(eclVec(p.lon, p.lat || 0)); const a = b.line.geometry.attributes.position; a.setXYZ(1, b.g.position.x, b.g.position.y, b.g.position.z); a.needsUpdate = true; b.lab.b.setAttribute('aria-label', `${n}, ${degText(p.lon)}`); b.g.rotation.x = Math.PI / 2; }
    for (const c of [...asp.children]) { asp.remove(c); c.geometry.dispose(); c.material.dispose(); }
    for (const a of list || []) { const p = planets[a.from], q = planets[a.to]; if (!p || !q || !bodies[a.from] || !bodies[a.to]) continue; const tight = Math.max(.25, 1 - (a.orb ?? 3) / 9); const A = eclVec(p.lon, p.lat || 0), B = eclVec(q.lon, q.lat || 0), color = cssColor(ASPECT_COLORS[a.aspect] || '--chart-muted'); asp.add(lineFrom([A, B], color, tight)); }
    st.poke(3);
  };
  place(chart.planets, aspects);

  st.onFrame = () => { lamp.position.copy(st.camera.position).applyAxisAngle(tmp.set(0, 1, 0), .5); lamp.position.y += 1.2; return false; };
  // look down on the ring from the side its north pole leans to, so it opens like a wheel
  const view = () => { const n = new THREE.Vector3(0, 0, 1).applyMatrix4(eclMat()); if (n.y < 0) n.negate(); const h = Math.hypot(n.x, n.z) > .05 ? new THREE.Vector3(n.x, 0, n.z).normalize() : new THREE.Vector3(0, 0, 1); const tilt = Math.acos(Math.min(1, n.y)), lean = .62, dir = n.clone().multiplyScalar(Math.cos(lean)).addScaledVector(tilt > lean ? h.clone().addScaledVector(n, -h.dot(n)).normalize() : new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize(), Math.sin(lean)).normalize(); return { yaw: Math.atan2(dir.x, dir.z), pitch: Math.max(.18, Math.min(1.35, Math.asin(dir.y))) }; };
  const start = yaw === null ? view() : { yaw, pitch }; st.look(start, true);

  const api = Object.assign(st, {
    setTime(date, planets, list, { withHouses = false } = {}) { setSky(norm360(gast(date) + lon)); if (planets) place(planets, list); houseGroup.visible = withHouses; for (const l of houseLabels) l.on = withHouses; st.poke(2); },
    reset() { setSky(th0); houseGroup.visible = houses; for (const l of houseLabels) l.on = true; place(chart.planets, aspects); },
    inside(on) { st.state.inside = st.goal.inside = on; st.camera.fov = on ? 72 : 42; st.camera.updateProjectionMatrix(); ground.material.opacity = on ? .85 : .2; ground.position.y = on ? -.02 : 0; earth.visible = !on; st.look(on ? { yaw: Math.PI, pitch: .45 } : start, true); fade.value = on ? 0 : 1; st.spin(on ? 0 : spin); },
    show(what, on) { const m = { stars: starGroup, houses: houseGroup, aspects: asp, figures: starGroup.getObjectByName('figures') }[what]; if (m) m.visible = on; if (what === 'houses') for (const l of houseLabels) l.on = on; if (what === 'names') { if (on && !conLabels.done) { conLabels.done = conLabels.map(([t, p]) => st.label({ html: `<small>${t}</small>`, pos: v => v.copy(p).applyMatrix4(j2000.matrixWorld), cls: 'is-house', color: '#9fb0e8', facing: (p, cam) => !st.state.inside && p.dot(cam) > 0 })); } for (const l of conLabels.done || []) l.on = on; } st.poke(2); },
  });
  st.spin(spin);
  return api;
}
