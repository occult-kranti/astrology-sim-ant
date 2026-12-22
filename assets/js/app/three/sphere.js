// sphere.js — a chart as the thing it is a picture of: the sky round one place.
// Every point is placed by the same numbers the flat wheel uses. The sky group
// is in the equatorial frame and turns once a sidereal day about the pole; the
// ground, the meridian and the houses stay still, as they do for you.
// The bowl behind it is Philipp Otto Runge's idea of 1810, a globe of all the
// colours: pure round the Sun's path, paling to the page at the two poles.
import { createStage, THREE, lineFrom, cssColor } from './stage.js';
import { lonColor, signColor, inkOn, mix } from '../../core/hue.js';
import * as Astronomy from '../../lib/astronomy.js';
import { obliquity, gast, SIGN_GLYPHS, SIGNS, PLANET_GLYPHS, MODERN_GLYPHS, norm360 } from '../../core/astro.js';
import { STARS, FIGURES, CON_NAMES } from '../../core/data/star-field.js';
import { degText } from '../../core/sky-facts.js';

const D = Math.PI / 180, GL = { ...PLANET_GLYPHS, ...MODERN_GLYPHS };
export const eclVec = (lon, lat = 0, r = 1) => new THREE.Vector3(r * Math.cos(lat * D) * Math.cos(lon * D), r * Math.cos(lat * D) * Math.sin(lon * D), r * Math.sin(lat * D));
const HARD = new Set(['Square', 'Opposition']);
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
  const ink = cssColor('--ui-ink', '#17171a', host), page = cssColor('--stage-page', '', host) || cssColor('--ui-canvas', '#fbfbf9', host), dark = document.documentElement.dataset.uiTheme === 'midnight';
  scene.add(new THREE.AmbientLight('#ffffff', 2.3));
  const sky = new THREE.Group(); sky.matrixAutoUpdate = false; scene.add(sky);
  const ecl = new THREE.Group(); ecl.rotation.x = eps * D; sky.add(ecl);
  const j2000 = new THREE.Group(); sky.add(j2000); const RB = 1.86;
  { const r = Astronomy.Rotation_EQJ_EQD(at0).rot; j2000.matrixAutoUpdate = false; j2000.matrix.set(r[0][0], r[1][0], r[2][0], 0, r[0][1], r[1][1], r[2][1], 0, r[0][2], r[1][2], r[2][2], 0, 0, 0, 0, 1); }

  // --- the bowl of colour, and a veil over the half that is below the ground
  { const W = small ? 48 : 72, H = 32, g = new THREE.SphereGeometry(RB, W, H), P = g.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color(), cache = {};
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getZ(i), z = P.getY(i); const la = Math.asin(Math.max(-1, Math.min(1, z / RB))) / D, lo = Math.round(norm360(Math.atan2(y, x) / D)), k = Math.round(Math.min(1, .1 + (Math.abs(la) / 78) ** .85) * 24) / 24; P.setXYZ(i, x, y, z); c.set(cache[lo + '|' + k] ??= mix(lonColor(lo), page, k)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const bowl = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, transparent: true })); bowl.name = 'bowl'; bowl.renderOrder = -5; bowl.material.side = THREE.FrontSide; ecl.add(bowl);
    const v = new THREE.Mesh(new THREE.SphereGeometry(RB * .985, small ? 32 : 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: page, transparent: true, opacity: dark ? .45 : .5, side: THREE.BackSide, depthWrite: false })); v.renderOrder = -4; scene.add(v); }

  // --- the starry shell. Only the far half shows from outside, so nothing hides the chart.
  const starGroup = new THREE.Group(); j2000.add(starGroup); const conLabels = [], RS = 1.76;
  const fade = { value: 1 }, far = `uniform float uOut; varying float vF; void side(vec3 p){ vec3 w=(modelMatrix*vec4(p,1.)).xyz; vF=mix(1., smoothstep(-.15,.35,-dot(normalize(w),normalize(cameraPosition+vec3(1e-5)))), uOut); }`;
  if (stars) {
    const al = [], n = STARS.length / 4, keep = small ? Math.floor(n * .66) : n, pos = [], cols = [], sz = [], col = new THREE.Color();
    for (let i = 0; i < keep; i++) { const ra = STARS[i * 4] / 20 * D, de = STARS[i * 4 + 1] / 20 * D, m = STARS[i * 4 + 2] / 10, bv = STARS[i * 4 + 3] / 10; pos.push(RS * Math.cos(de) * Math.cos(ra), RS * Math.cos(de) * Math.sin(ra), RS * Math.sin(de)); { const a = Math.max(.3, 1.05 - m * .15), k = dark ? 1 : .1; col.setRGB(k, k, k); al.push(a); } cols.push(col.r, col.g, col.b); sz.push(Math.max(1.5, 6.4 - m * 1.25)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(al, 1)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(sz, 1));
    starGroup.add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOut: fade, uR: { value: st.renderer.getPixelRatio() } }, vertexShader: `attribute vec3 aCol; attribute float aSize; attribute float aA; uniform float uR; varying float vA; varying vec3 vC; ${far} void main(){ side(position); vC=aCol; vA=aA; gl_PointSize=aSize*uR; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec3 vC; varying float vF; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.55,d)*vF*vA; if(a<.02) discard; gl_FragColor=vec4(vC,a); }` })));
    const seg = [], q = (a, d) => [RS * Math.cos(d / 20 * D) * Math.cos(a / 20 * D), RS * Math.cos(d / 20 * D) * Math.sin(a / 20 * D), RS * Math.sin(d / 20 * D)];
    for (const [id, ls] of FIGURES) { const c = new THREE.Vector3(); for (const l of ls) for (let i = 0; i < l.length; i += 2) { const p = q(l[i], l[i + 1]); c.add(new THREE.Vector3(...p)); if (i) seg.push(...q(l[i - 2], l[i - 1]), ...p); } if (CON_NAMES[id]) conLabels.push([CON_NAMES[id], c.setLength(RS)]); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); const fig = new THREE.LineSegments(f, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOut: fade }, vertexShader: `${far} void main(){ side(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying float vF; void main(){ gl_FragColor=vec4(vec3(${dark ? '1.' : '.1'}),vF*.22); }` })); fig.name = 'figures'; starGroup.add(fig);
  }

  // --- the twelve signs: a flat ring lying in the Sun's path, one colour each
  { const pos = [], col = [], idx = [], c = new THREE.Color(), R0 = 1.12, R1 = 1.34; let k = 0;
    for (let s = 0; s < 12; s++) for (let i = 0; i < 10; i++) { const a = s * 30 + .35 + i * 2.93; for (const [l, r] of [[a, R0], [a + 2.93, R0], [a, R1], [a + 2.93, R1]]) { const p = eclVec(l, 0, r); pos.push(p.x, p.y, p.z); c.set(signColor(s)); col.push(c.r, c.g, c.b); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    ecl.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    const ln = []; for (let d = 0; d < 360; d += small ? 5 : 2) { const a = eclVec(d, 0, R0 - .012), b = eclVec(d, 0, R0 - (d % 10 === 0 ? .05 : .028)); ln.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3)); ecl.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: .45 })));
  }
  // --- fixed frame: ground, compass, meridian, pole
  const frame = new THREE.Group(); scene.add(frame);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.0, 64), new THREE.MeshBasicMaterial({ color: page, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false })); ground.rotation.x = -Math.PI / 2; frame.add(ground);
  const circ = (f, c, o) => frame.add(lineFrom(Array.from({ length: 97 }, (_, i) => f(i / 96 * 2 * Math.PI)), c, o));
  circ(a => new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), ink, .6); circ(a => new THREE.Vector3(0, Math.cos(a), Math.sin(a)), ink, .1);
  { const ax = localAxes(lat); frame.add(lineFrom([ax.pole.clone().multiplyScalar(-1.12), ax.pole.clone().multiplyScalar(1.12)], ink, .25)); const eq = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * 2 * Math.PI; eq.push(ax.south.clone().multiplyScalar(Math.cos(a)).addScaledVector(ax.west, Math.sin(a))); } frame.add(lineFrom(eq, ink, .1)); }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(.028, 16, 12), new THREE.MeshBasicMaterial({ color: ink })); frame.add(earth);
  for (const [t, x, z] of [['N', 0, -1.07], ['E', 1.07, 0], ['S', 0, 1.07], ['W', -1.07, 0]]) st.label({ html: t, pos: v => v.set(x, 0, z), cls: 'is-house' });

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
      const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; pts.push(pole.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))); } houseGroup.add(lineFrom(pts, ink, ang ? .32 : .1)); houseGroup.add(lineFrom([c.clone().multiplyScalar(.3), c.clone().multiplyScalar(ang ? 1.36 : 1.1)], ink, ang ? .95 : .4));
      const mid = eclVec(chart.cusps[h] + norm360(chart.cusps[h % 12 + 1] - chart.cusps[h]) / 2, 0, .4).applyMatrix4(E); if (!small) houseLabels.push(st.label({ html: String(h), pos: v => v.copy(mid), cls: 'is-house' })); }
    for (const [t, l] of [['Rising', chart.asc], ['Midheaven', chart.mc]]) if (Number.isFinite(l)) { const p = eclVec(l, 0, 1.52).applyMatrix4(E); houseLabels.push(st.label({ html: `<small>${t}</small>`, pos: v => v.copy(p), cls: 'is-house is-angle' })); }
  }

  // --- signs and planets
  const tmp = new THREE.Vector3(), behind = (p, cam) => !st.state.inside && p.dot(cam) < -.05;
  const eclWorld = base => v => v.copy(base).applyMatrix4(ecl.matrixWorld);
  for (let s = 0; s < 12; s++) { const base = eclVec(s * 30 + 15, 0, 1.23); st.label({ html: SIGN_GLYPHS[s], pos: eclWorld(base), cls: 'is-sign', color: inkOn(signColor(s)), title: SIGNS[s], onClick: onSign && (() => onSign(s)) }); }
  const bodies = {}, names = Object.keys(chart.planets).filter(n => chart.planets[n] && GL[n]);
  const lamp = new THREE.DirectionalLight('#ffffff', 1.5); scene.add(lamp, lamp.target);
  const SIZE = { Sun: .108, Moon: .1, Jupiter: .09, Saturn: .084, Venus: .08, Mars: .078, Mercury: .072 };
  for (const n of names) {
    const point = /Node|Fortune/.test(n), r = (point ? .046 : SIZE[n] || .066) * (small ? 1.3 : 1), g = new THREE.Group(), color = lonColor(chart.planets[n].lon);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, small ? 20 : 32, small ? 14 : 20), new THREE.MeshLambertMaterial({ color })); g.add(ball);
    ecl.add(g); const line = lineFrom([new THREE.Vector3(), new THREE.Vector3()], ink, .16); ecl.add(line);
    bodies[n] = { g, line, ball, lab: st.label({ html: `${GL[n]}`, color: inkOn(color), cls: 'is-planet' + (point ? ' is-point' : ''), title: `${n}, ${degText(chart.planets[n].lon)}`, onClick: onPick && (() => onPick(n)), pos: v => v.copy(g.position).applyMatrix4(ecl.matrixWorld) }) };
  }
  // a line between two planets runs from one's colour to the other's; hard
  // angles are a row of beads, easy ones a rod
  const UP = new THREE.Vector3(0, 1, 0), bead = new THREE.SphereGeometry(1, 8, 6), beadMat = new THREE.MeshBasicMaterial();
  const joint = (A, B, ca, cb, r, hard) => {
    const d = B.clone().sub(A), L = d.length(), a = new THREE.Color(ca), b = new THREE.Color(cb);
    if (hard) { const n = Math.max(4, Math.round(L / .062)), m = new THREE.InstancedMesh(bead, beadMat, n), M4 = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const t = (i + .5) / n; M4.makeScale(r * 1.5, r * 1.5, r * 1.5).setPosition(A.clone().addScaledVector(d, t)); m.setMatrixAt(i, M4); m.setColorAt(i, c.copy(a).lerp(b, t)); } return m; }
    const g = new THREE.CylinderGeometry(r, r, L, 7, 1, true), P = g.attributes.position, col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const c = P.getY(i) < 0 ? a : b; col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  };
  const asp = new THREE.Group(); ecl.add(asp);
  const place = (planets, list) => {
    for (const n of names) { const p = planets[n], b = bodies[n]; if (!p || !b) continue; b.g.position.copy(eclVec(p.lon, p.lat || 0)); const a = b.line.geometry.attributes.position; a.setXYZ(1, b.g.position.x, b.g.position.y, b.g.position.z); a.needsUpdate = true; b.lab.b.setAttribute('aria-label', `${n}, ${degText(p.lon)}`); const c = lonColor(p.lon); b.ball.material.color.set(c); b.lab.b.style.setProperty('--c', inkOn(c)); }
    for (const c of [...asp.children]) { asp.remove(c); if (c.isInstancedMesh) c.dispose(); else { c.geometry.dispose(); c.material.dispose(); } }
    for (const a of list || []) { const p = planets[a.from], q = planets[a.to]; if (!p || !q || !bodies[a.from] || !bodies[a.to]) continue; const orb = a.orb ?? 3, A = eclVec(p.lon, p.lat || 0), B = eclVec(q.lon, q.lat || 0); if (A.distanceTo(B) < .12) continue; asp.add(joint(A, B, lonColor(p.lon), lonColor(q.lon), orb <= 1 ? .011 : orb <= 3 ? .0075 : .0042, HARD.has(a.aspect))); }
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
    inside(on) { st.state.inside = st.goal.inside = on; st.camera.fov = on ? 72 : 42; st.camera.updateProjectionMatrix(); ground.material.opacity = on ? .9 : .34; ground.position.y = on ? -.02 : 0; earth.visible = !on; st.look(on ? { yaw: Math.PI, pitch: .45 } : start, true); fade.value = on ? 0 : 1; st.spin(on ? 0 : spin); },
    show(what, on) { const m = { stars: starGroup, houses: houseGroup, aspects: asp, figures: starGroup.getObjectByName('figures') }[what]; if (m) m.visible = on; if (what === 'houses') for (const l of houseLabels) l.on = on; if (what === 'names') { if (on && !conLabels.done) { conLabels.done = conLabels.map(([t, p]) => st.label({ html: `<small>${t}</small>`, pos: v => v.copy(p).applyMatrix4(j2000.matrixWorld), cls: 'is-house', facing: (p, cam) => !st.state.inside && p.dot(cam) > 0 })); } for (const l of conLabels.done || []) l.on = on; } st.poke(2); },
  });
  st.spin(spin);
  return api;
}
