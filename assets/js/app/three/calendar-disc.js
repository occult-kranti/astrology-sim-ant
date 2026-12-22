// calendar-disc.js — paints the rings once on a canvas, then uses the same
// painting flat, or lifted into a stepped wheel. The outer ring is the zodiac in
// the twelve light tints; every calendar inside it has one tint of its own.
import { signColor, INK, mix } from '../../core/hue.js';
import { cssColor } from './stage.js';
import { ringDate } from '../../core/calendar-rings.js';
const FACE = '"Title Page", "Marcellus", Georgia, serif', look = () => ({ page: cssColor('--ui-canvas', '#efe3c8'), ink: cssColor('--ui-ink', '#17171a') });
export const TURN = 2 * Math.PI / 365, R0 = 1, SUNBAND = [.905, 1], RING = [.3, .9], MOON = [.23, .29];
export function paint(size, m) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), H = size / 2, U = H * .985; g.translate(H, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  const ang = i => (i - .5) * TURN - Math.PI / 2; // the centre day sits at the top, later days clockwise
  const wedge = (a, b, r0, r1, fill) => { g.beginPath(); g.arc(0, 0, r1 * U, a, b); g.arc(0, 0, r0 * U, b, a, true); g.closePath(); g.fillStyle = fill; g.fill(); };
  const curved = (t, a, b, r, font, color) => { g.font = font; g.fillStyle = color; const w = [...t].map(x => g.measureText(x).width), W = w.reduce((x, y) => x + y, 0) * 1.02, room = (b - a) * r * U; if (W > room * .94) return false; let mid = (a + b) / 2; const flip = false; let at = mid - W / (r * U) / 2; for (let i = 0; i < t.length; i++) { const wi = w[i] * 1.02 / (r * U); g.save(); g.rotate(at + wi / 2 + Math.PI / 2); g.translate(0, -r * U); g.fillText(t[i], 0, 0); g.restore(); at += wi; } return true; };
  const { page, ink } = look(), night = page.toLowerCase() === '#1b191c', light = night ? '#eadfc8' : page, circle = (r, w, c = night ? INK : ink) => { g.beginPath(); g.arc(0, 0, r * U, 0, 7); g.strokeStyle = c; g.lineWidth = U * w; g.stroke(); }; g.beginPath(); g.arc(0, 0, U, 0, 7); g.fillStyle = light; g.fill();
  for (const s of m.sun) { const a = ang(s.from), b = ang(s.to); const sc = mix(signColor(s.sign), light, .38), si = INK; wedge(a, b, ...SUNBAND, sc); g.strokeStyle = INK; g.lineWidth = U * .002; g.beginPath(); g.moveTo(Math.cos(a) * SUNBAND[0] * U, Math.sin(a) * SUNBAND[0] * U); g.lineTo(Math.cos(a) * U, Math.sin(a) * U); g.stroke(); curved(s.name, a, b, .966, `400 ${U * .036}px ${FACE}`, si) || 0; g.save(); g.rotate((a + b) / 2 + Math.PI / 2); g.translate(0, -.931 * U); g.font = `${U * .034}px Astro`; g.fillStyle = si; g.fillText(s.glyph, 0, 0); g.restore(); }
  const n = m.rings.length, w = (RING[1] - RING[0]) / n;
  m.rings.forEach((r, k) => { const r1 = RING[1] - k * w, r0 = r1 - w * .97;
    wedge(0, 2 * Math.PI, r0, r1, mix(r.hue, light, .82));
    r.spans.forEach((s, j) => { const a = ang(s.from), b = ang(s.to); if (j % 2) wedge(a, b, r0, r1, mix(r.hue, light, .52)); g.strokeStyle = s.newYear ? '#98291b' : INK; g.lineWidth = U * (s.newYear ? .006 : .0016); g.beginPath(); g.moveTo(Math.cos(a) * r0 * U, Math.sin(a) * r0 * U); g.lineTo(Math.cos(a) * r1 * U, Math.sin(a) * r1 * U); g.stroke();
      const rr = (r0 + r1) / 2 + w * .13, f = U * w * .56; for (const [t, q] of [[s.month, 1], [s.month, .82], [s.month.slice(0, 4), .9], [s.month.slice(0, 3), .7]]) if (curved(t, a, b, rr, `400 ${f * q}px ${FACE}`, INK)) break; });
    // a tick a day
    g.strokeStyle = INK; g.globalAlpha = .6; g.lineWidth = U * .0009; g.beginPath(); for (let i = -m.half; i <= m.half; i++) { const a = ang(i), l = w * .1; g.moveTo(Math.cos(a) * r0 * U, Math.sin(a) * r0 * U); g.lineTo(Math.cos(a) * (r0 + l) * U, Math.sin(a) * (r0 + l) * U); } g.stroke(); g.globalAlpha = 1;
    circle(r0, .0022, INK); circle(r1, .0012, INK); });
  circle(SUNBAND[0], .002, INK); circle(.997, .005, INK);
  g.beginPath(); g.arc(0, 0, RING[0] * U, 0, 7); g.fillStyle = light; g.fill(); circle(RING[0], .005, INK); circle(RING[0] - .008, .0015, INK);
  for (const q of m.moon) { const a = ang(q.i + .5), x = Math.cos(a) * .264 * U, y = Math.sin(a) * .264 * U, dark = (1 + Math.cos(q.phase * Math.PI / 180)) / 2; g.beginPath(); g.arc(x, y, U * (.0014 + .0052 * dark), 0, 7); g.fillStyle = INK; g.fill(); if (Math.abs(q.phase - 180) < 6.2) { g.beginPath(); g.arc(x, y, U * .0075, 0, 7); g.fillStyle = light; g.fill(); g.strokeStyle = INK; g.lineWidth = U * .0022; g.stroke(); } }
  // the Sun in the middle, as printers cut it: straight and wavy rays by turns
  g.strokeStyle = INK; g.fillStyle = '#d8b160'; g.lineWidth = U * .0022; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, r = U * (i % 2 ? .19 : .225); g.beginPath(); g.moveTo(Math.cos(a - .075) * U * .125, Math.sin(a - .075) * U * .125); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + .075) * U * .125, Math.sin(a + .075) * U * .125); if (i % 2 === 0) g.fill(); g.stroke(); }
  g.beginPath(); g.arc(0, 0, U * .118, 0, 7); g.fillStyle = mix('#d8b160', light, .3); g.fill(); g.lineWidth = U * .004; g.stroke(); circle(.106, .0014, INK);
  g.fillStyle = INK; g.font = `${U * .12}px Astro`; g.fillText('☉', 0, U * .006);
  return c;
}
const st0 = h => h.clientWidth < 560 ? 4.0 : 3.75;
export async function buildDisc(host, m, { onDay }) {
  const { createStage, THREE, lineFrom } = await import('./stage.js');
  const st = createStage(host, { fov: 34, dist: st0(host), min: 1.6, max: 7, yaw: 0, pitch: 1.12, target: [0, 0, -.06], pitchLimit: [.35, 1.5], label: 'A calendar wheel. Drag sideways to turn it a day at a time.' });
  const wheel = new THREE.Group(); st.scene.add(wheel); let tex = null, base = 0, off = 0, shown = 0;
  const { page, ink } = look(), edge = new THREE.MeshBasicMaterial({ color: mix(page, ink, .34) }), hoop = (r, y) => lineFrom(Array.from({ length: 121 }, (_, i) => new THREE.Vector3(r * Math.cos(i * Math.PI / 60), y, r * Math.sin(i * Math.PI / 60))), ink, .9);
  const steps = [[SUNBAND[0], 1.0], ...m.rings.map((_, k) => { const w = (RING[1] - RING[0]) / m.rings.length; return [RING[1] - (k + 1) * w, RING[1] - k * w]; }), [0, RING[0]]], face = new THREE.MeshBasicMaterial();
  steps.forEach(([r0, r1], k) => { const h = .02 + k * .021, g = new THREE.RingGeometry(r0, r1, 120, 1), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) * .4925, .5 + p.getY(i) * .4925); const top = new THREE.Mesh(g, face); top.rotation.x = -Math.PI / 2; top.position.y = h; wheel.add(top); const rim = new THREE.Mesh(new THREE.CylinderGeometry(r1, r1 + .003, h, 120, 1, true), edge); rim.position.y = h / 2; wheel.add(rim, hoop(r1, h + .001)); });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, .03, 96), new THREE.MeshBasicMaterial({ color: page })); plate.position.y = -.018; st.scene.add(plate, hoop(1.07, .001), hoop(1.055, .001), hoop(1.07, -.032));
  // the pointer: an ink rule, fixed over the chosen day
  const topY = .02 + (steps.length - 1) * .021, arm = new THREE.Group(); { const s = new THREE.Shape(); s.moveTo(-.009, .0); s.lineTo(.009, .0); s.lineTo(.007, 1.06); s.lineTo(0, 1.1); s.lineTo(-.007, 1.06); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .007, bevelEnabled: false }), a = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: ink })); a.rotation.x = -Math.PI / 2; a.position.y = topY + .02; arm.add(a); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.02, .028, .04, 32), new THREE.MeshBasicMaterial({ color: ink })); hub.position.y = topY + .02; arm.add(hub); } st.scene.add(arm);
  const skin = mm => { m = mm; tex?.dispose(); tex = new THREE.CanvasTexture(paint(st.small ? 2048 : 2560, m)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; face.map = tex; face.needsUpdate = true; st.poke(3); };
  skin(m);
  const api = Object.assign(st, { skin(mm) { base = off = shown = 0; wheel.rotation.y = 0; skin(mm); }, to(d) { off = d; st.poke(); }, get off() { return off; } });
  st.onFrame = (t, dt) => { const e = off - shown; if (Math.abs(e) < .002) { shown = off; } else shown += e * (1 - Math.exp(-dt / 80)); wheel.rotation.y = shown * TURN; return Math.abs(e) >= .002; };
  let acc = 0; st.onDrag = (dx, dy) => { if (Math.abs(dx) >= Math.abs(dy) * .8) { acc += dx * -.22; const n = Math.trunc(acc); acc -= n; off += n; if (n) onDay(n); st.poke(); return true; } return false; };
  st.onKey = e => { const n = { ArrowLeft: -1, ArrowRight: 1, PageUp: 30, PageDown: -30 }[e.key]; if (!n) return false; off += n; onDay(n); st.poke(); return true; };
  // turning the wheel is turning the year, a day to a degree; each ring can be read under the pointer
  let part = 0; const p = new THREE.Vector3(); Object.defineProperties(st.view, Object.getOwnPropertyDescriptors({
    turn(d, now) { part += d * 365 / 360; const n = Math.trunc(part); part -= n; if (n) { off += n; if (now) shown = off; onDay(n); st.poke(); } },
    list() { const f = this.frame(); return ringNotes(m, Math.round(off), r => { p.set(0, topY, -r).project(st.camera); return { x: f.left + (p.x * .5 + .5) * f.w, y: f.top + (-p.y * .5 + .5) * f.h, w: 22, h: 22 }; }); },
    focus(l) { const f = this.frame(); return { x: f.cx, y: f.top, best: l[1] }; }, bring: () => false, under: () => null, get moved() { return Math.abs(st.goal.dist - st0(host)) > .02 || Math.abs(st.goal.pitch - 1.12) > .01; }, reset() { st.look({ dist: st0(host), pitch: 1.12, yaw: 0 }); } }));
  return api;
}
// what stands under the pointer, ring by ring; at(r) says where a ring is on the screen
export function ringNotes(m, i, at) {
  const day = new Date(+m.centre + i * 864e5), w = (RING[1] - RING[0]) / m.rings.length, sun = m.sun.find(s => i >= s.from && i < s.to);
  return [...(sun ? [{ t: 'Sun in ' + sun.name, ...at((SUNBAND[0] + 1) / 2) }] : []), ...m.rings.map((r, k) => { const q = ringDate(r.id, day); return { t: r.name, title: `${r.name}: ${q.day} ${q.month}${q.year ? ' ' + q.year : ''}`, text: r.line + (r.starts === 'sunset' ? ' The day starts at the sunset before.' : ''), open: { href: new URL('../../../../' + r.page, import.meta.url).href }, ...at(RING[1] - (k + .5) * w) }; })];
}
