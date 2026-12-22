// web.js — the net of connections as a hanging thing: planets in the middle,
// signs round them, houses under the signs, the Tree above, the geomancers'
// figures below. Pull one node and only its threads stay lit.
import { createStage, THREE, cssColor } from './stage.js';
import { signColor, INK, mix } from '../../core/hue.js';
import { SIGNS } from '../../core/astro.js';
import { SOURCES } from '../../core/web-graph.js';
import { SEPHIROTH } from '../../core/data/kabbalah-data.js';
const D = Math.PI / 180, COL = { house: '#d9c7a2', day: '#d18a63', metal: '#b9a27c', stone: '#74a29b', square: '#d8b160', sphere: '#9682a4', card: '#7e89b0', figure: '#b67c8e' }, SIGN = Object.fromEntries(SIGNS.map((s, i) => [String(s.name || s).toLowerCase(), signColor(i)]));
export function layout(g) {
  const pos = new Map(), put = (i, x, y, z) => pos.set(i, new THREE.Vector3(x, y, z)), by = t => [...g.nodes.values()].filter(n => n.type === t), ring = (list, r, y, a0 = 0) => list.forEach((n, i) => { const a = (a0 + i * 360 / list.length) * D; put(n.id, Math.cos(a) * r, y, Math.sin(a) * r); });
  ring(by('planet'), .95, 0, -90); ring(by('sign'), 2.15, 0, 15); ring(by('house'), 1.85, -.95, 15); ring(by('figure'), 1.35, -1.85, 0);
  const tree = (x, y) => [(x - .5) * 1.9, 2.95 - y * .3, 0], sp = Object.fromEntries(SEPHIROTH.map(s => [s.key, s])), ys = SEPHIROTH.map(s => s.y), my = Math.max(...ys);
  for (const s of SEPHIROTH) put('t-' + s.key, (s.x - .5) * 1.9, 3.05 - s.y / my * 1.95, 0);
  for (const n of by('card')) { const e = n.links.filter(l => l.b.startsWith('t-')); if (e.length > 1) { const a = pos.get(e[0].b), b = pos.get(e[1].b); put(n.id, (a.x + b.x) / 2, (a.y + b.y) / 2, .16); } }
  const count = {}; for (const t of ['day', 'metal', 'square', 'stone']) for (const n of by(t)) { const p = n.links.find(l => g.nodes.get(l.a)?.type === 'planet')?.a, c = pos.get(p); if (!c) continue; const k = count[p] = (count[p] || 0) + 1, a = k * 62 * D + c.x; const out = c.clone().setLength(1.2 + (k % 2) * .16); put(n.id, out.x + Math.cos(a) * .2, (k % 3 - 1) * .27, out.z + Math.sin(a) * .2); }
  return pos;
}
function ringTexture() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); return new THREE.CanvasTexture(c); }
export function buildWeb(host, g, { onPick }) {
  const st = createStage(host, { fov: 40, dist: 8.2, min: 2.4, max: 13, yaw: .35, pitch: .24, target: [0, .55, 0], touchAll: false, label: 'A net of planets, signs, houses, letters and stones. Every point is a button.' }), { scene } = st, pos = layout(g);
  const ink = cssColor('--ui-ink', '#24170e'), night = document.documentElement.dataset.uiTheme === 'midnight', page = night ? '#eadfc8' : cssColor('--ui-canvas', '#efe3c8'), tint = n => n.type === 'planet' ? page : mix(n.type === 'sign' ? SIGN[n.id] : COL[n.type], page, .3);
  const all = [...g.nodes.values()].filter(n => pos.has(n.id)), P = [], C = [], Z = [], c = new THREE.Color();
  for (const n of all) { const p = pos.get(n.id); P.push(p.x, p.y, p.z); c.set(tint(n)).convertLinearToSRGB(); C.push(c.r, c.g, c.b); Z.push({ planet: 36, sign: 32, sphere: 19, house: 13, card: 11 }[n.type] || 10); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); pg.setAttribute('aS', new THREE.Float32BufferAttribute(Z, 1)); pg.setAttribute('aO', new THREE.Float32BufferAttribute(all.map(() => 1), 1));
  scene.add(new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { r: { value: st.renderer.getPixelRatio() } }, vertexShader: 'attribute vec3 aC; attribute float aS; attribute float aO; uniform float r; varying vec3 v; varying float o; void main(){ v=aC; o=aO; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=aS*r*clamp(7./-p.z,.5,2.2); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 v; varying float o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.86,d); vec3 c=mix(v,vec3(.141,.09,.055),smoothstep(.74,.82,d)); if(a<.02) discard; gl_FragColor=vec4(c,a*o); }' })));
  // threads, each a gentle arc bowed away from the middle
  const E = g.edges.filter(e => pos.has(e.a) && pos.has(e.b)), seg = st.small ? 8 : 12, V = [], EC = [], a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), q = new THREE.Vector3(), at = (t, out) => out.copy(a).multiplyScalar((1 - t) ** 2).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(b, t * t);
  for (const e of E) { a.copy(pos.get(e.a)); b.copy(pos.get(e.b)); m.copy(a).add(b).multiplyScalar(.5); m.x *= 1.22; m.z *= 1.22; for (let i = 0; i < seg; i++) { at(i / seg, q); V.push(q.x, q.y, q.z); at((i + 1) / seg, q); V.push(q.x, q.y, q.z); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(V.length / 3 * 4), 4)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
  let sel = null, src = null; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), color: ink, transparent: true, depthWrite: false })); halo.scale.setScalar(.62); halo.visible = false; scene.add(halo);
  const near = new Set(), labels = new Map();
  for (const n of all) { const big = /planet|sign|sphere|house/.test(n.type), p = pos.get(n.id); labels.set(n.id, st.label({ html: n.type === 'planet' || n.type === 'sign' ? n.glyph : `<small>${n.label}</small>`, cls: n.type === 'planet' ? 'is-planet' : n.type === 'sign' ? 'is-sign' : 'is-node', color: n.type === 'planet' || n.type === 'sign' ? INK : ink, title: n.label, onClick: () => onPick(n.id), pos: v => (sel ? n.id === sel || near.has(n.id) : big && n.type !== 'house') ? v.copy(p).add(q.set(0, n.type === 'planet' || n.type === 'sign' ? 0 : .13, 0)) : null })); }
  const paint = () => { const col = lg.attributes.color; near.clear(); if (sel) for (const e of E) if (e.a === sel || e.b === sel) near.add(e.a === sel ? e.b : e.a); E.forEach((e, k) => { const on = (!src || src === e.src), hit = sel && (e.a === sel || e.b === sel); c.set(night ? mix(SOURCES[e.src][1], '#eadfc8', .5) : SOURCES[e.src][1]); const o = !on ? .015 : sel ? (hit ? .95 : .06) : .42; for (let i = 0; i < seg * 2; i++) col.setXYZW(k * seg * 2 + i, c.r, c.g, c.b, o); }); col.needsUpdate = true; const O = pg.attributes.aO; all.forEach((n, i) => O.setX(i, !sel || n.id === sel || near.has(n.id) ? 1 : .16)); O.needsUpdate = true; st.poke(3); };
  const api = Object.assign(st, {
    pick(i) { sel = i; const p = i && pos.get(i); halo.visible = !!p; if (p) { halo.position.copy(p); st.look({ tx: p.x * .35, ty: p.y * .6 + .12, tz: p.z * .35, dist: st.camera.aspect < 1 ? 8 : Math.min(st.goal.dist, 6.6), yaw: Math.hypot(p.x, p.z) > .4 ? near2(st.goal.yaw, Math.atan2(p.x, p.z)) : st.goal.yaw }); } else st.look({ tx: 0, ty: .55, tz: 0, dist: 8.2 }); paint(); },
    source(s) { src = s; paint(); },
  });
  const near2 = (from, to) => from + ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  paint(); st.spin(.05); return api;
}
