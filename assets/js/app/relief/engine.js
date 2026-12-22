// engine.js — drawing in relief: a paper stage drawn with ink on a 2D canvas.
// Everything has a place in depth (x, y on the ground, z up). One camera turns
// it into a flat plan, a 2.5D view (parallel, like a stepped paper model) or a
// 2.75D view (near things larger, far things smaller), and slides between them.
import { registerView } from '../view-registry.js';
const D = Math.PI / 180, TAU = Math.PI * 2;
export { D, TAU };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
// a repeatable random number, so a drawing never changes between two visits
export const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function palette() {
  const s = getComputedStyle(document.documentElement), v = (n, d) => s.getPropertyValue(n).trim() || d, night = document.documentElement.dataset.uiTheme === 'midnight';
  return { night, ink: v('--ui-ink', '#24170e'), paper: v('--ui-canvas', '#efe3c8'), sheet: v('--ui-surface', '#f6ecd5'), shade: v('--ui-surface-2', '#e6d8b8'), muted: v('--ui-muted', '#5c4733'), red: v('--ui-danger', '#98291b'), gold: night ? '#b08d46' : '#d8b160', wash: night ? .5 : .62 };
}
export const TITLE = "'Title Page', 'Marcellus', Georgia, serif", BOOK = "'Reading Page', 'Literata', Georgia, serif", GLYPH = 'Astro';

// A canvas can't ask for its own letters, so they are fetched before the first word.
export const letters = () => Promise.all([["20px 'Title Page'", 'Aa'], ["20px 'Reading Page'", 'Aa'], ['20px Astro', '♈♄☉'], ['20px Astro', '♁☄']].map(([f, t]) => document.fonts?.load(f, t).catch(() => {})));

export class Camera {
  constructor(o = {}) { Object.assign(this, { yaw: 0, pitch: 50, persp: 0, f: 4.2, zoom: 100, cx: 0, cy: 0, x: 0, y: 0, z: 0 }, o); }
  aim() { this.cs = Math.cos(this.yaw * D); this.sn = Math.sin(this.yaw * D); this.sp = Math.sin(this.pitch * D); this.cp = Math.cos(this.pitch * D); return this; }
  // screen x, screen y, depth away from the eye, size there
  p(x, y, z = 0) {
    x -= this.x; y -= this.y; z -= this.z;
    const X = x * this.cs - y * this.sn, Y = x * this.sn + y * this.cs, d = Y * this.cp - z * this.sp, q = this.f + this.persp * d, k = q > .12 ? this.f / q : this.f / .12;
    return [this.cx + X * k * this.zoom, this.cy - (Y * this.sp + z * this.cp) * k * this.zoom, d, k];
  }
}

export class Plate {
  constructor(host, draw, o = {}) {
    this.host = host; this.draw = draw; this.cam = new Camera(o.cam); this.c = document.createElement('canvas'); this.c.className = 'relief-c'; this.c.setAttribute('aria-hidden', 'true'); host.append(this.c); this.g = this.c.getContext('2d'); this.max = o.dpr || 2; this.dead = false;
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host);
    this.io = new IntersectionObserver(e => { this.seen = e[0].isIntersecting; if (this.seen && this.dirty) this.ask(); }); this.io.observe(host); this.seen = true; this.fit();
  }
  fit() { const r = this.host.getBoundingClientRect(), k = Math.min(this.max, devicePixelRatio || 1); if (!r.width || !r.height) return; this.w = r.width; this.h = r.height; this.k = k; this.c.width = Math.round(r.width * k); this.c.height = Math.round(r.height * k); this.ask(); }
  ask() { this.dirty = true; if (this.raf || this.dead || !this.seen) return; this.raf = requestAnimationFrame(t => { this.raf = 0; if (this.dead) return; this.dirty = false; this.paint(t); }); }
  paint(t) { const g = this.g; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, this.w, this.h); g.lineJoin = 'round'; g.lineCap = 'round'; this.cam.aim(); this.draw(g, this.cam, this, t); this.view?.onMove?.(); }
  // move the camera somewhere, over a moment
  glide(to, ms = 700, done) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0; const from = {}, t0 = performance.now(), me = this.move = {}; for (const k in to) from[k] = this.cam[k] ?? this[k]; const go = () => { if (me !== this.move || this.dead) return; const q = ms ? clamp((performance.now() - t0) / ms, 0, 1) : 1, e = ease(q); for (const k in to) { const v = lerp(from[k], to[k], e); if (k in this.cam) this.cam[k] = v; else this[k] = v; } this.ask(); if (q < 1) requestAnimationFrame(go); else done?.(); }; go(); }
  kill() { this.dead = true; this.ro.disconnect(); this.io.disconnect(); cancelAnimationFrame(this.raf); this.c.remove(); this.gone?.(); }
}

// ---- strokes and shapes on the stage
export const path = (g, cam, pts, close = false) => { g.beginPath(); for (let i = 0; i < pts.length; i++) { const q = cam.p(pts[i][0], pts[i][1], pts[i][2] || 0); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } if (close) g.closePath(); };
export const ring = (r, z = 0, n = 120, a = 0, b = TAU) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [r * Math.cos(t), r * Math.sin(t), z]; });
export function line(g, cam, pts, w = 1, c, close) { path(g, cam, pts, close); if (c) g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
export function fill(g, cam, pts, c, a = 1) { path(g, cam, pts, true); const o = g.globalAlpha; g.globalAlpha = o * a; g.fillStyle = c; g.fill(); g.globalAlpha = o; }
// many short strokes in one go: [x0,y0,z0,x1,y1,z1]
export function ticks(g, cam, list, w, c) { g.beginPath(); for (const t of list) { const a = cam.p(t[0], t[1], t[2]), b = cam.p(t[3], t[4], t[5]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
// words lying on the ground at x, y, running along the direction a
export function lay(g, cam, plate, s, x, y, z, a, size, font, c, align = 'center') {
  const e = .01, o = cam.p(x, y, z), u = cam.p(x + e * Math.cos(a), y + e * Math.sin(a), z), v = cam.p(x + e * Math.sin(a), y - e * Math.cos(a), z), k = plate.k / e / 100;
  g.save(); g.setTransform((u[0] - o[0]) * k, (u[1] - o[1]) * k, (v[0] - o[0]) * k, (v[1] - o[1]) * k, o[0] * plate.k, o[1] * plate.k); g.font = `${size * 100}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 0); g.restore();
}
// words on a circle, letter by letter, their feet toward the middle
export function arcText(g, cam, plate, s, r, z, mid, size, font, c, spread = 1) {
  g.save(); g.font = `100px ${font}`; const w = [...s].map(ch => g.measureText(ch).width * size / 100 * spread), all = w.reduce((a, b) => a + b, 0); g.restore(); let t = mid + all / r / 2;
  [...s].forEach((ch, i) => { const m = t - w[i] / r / 2; lay(g, cam, plate, ch, r * Math.cos(m), r * Math.sin(m), z, m - Math.PI / 2, size, font, c); t -= w[i] / r; });
}
// upright words with a paper edge, so a line never runs through them
export function say(g, s, x, y, size, c, paper, font = BOOK, align = 'left') { g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = paper; g.lineWidth = Math.max(3, size * .3); g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
// ruled shading inside whatever path is current
export function rule(g, box, gap, angle, w, c, a = 1) { g.save(); g.clip(); g.translate(box[0] + box[2] / 2, box[1] + box[3] / 2); g.rotate(angle); const R = Math.hypot(box[2], box[3]) / 2 + gap; g.beginPath(); for (let y = -R; y <= R; y += gap) { g.moveTo(-R, y); g.lineTo(R, y); } g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.restore(); }

// ---- hands on the stage: drag, pinch, wheel and arrow keys
export function handle(plate, { drag, zoom, tap, end }) {
  const c = plate.c, on = new Map(); let moved = 0, gap = 0; c.style.touchAction = 'pan-y';
  c.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; gap = 0; try { c.setPointerCapture(e.pointerId); } catch { /* a made-up pointer has nothing to hold */ } });
  c.addEventListener('pointermove', e => { const p = on.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; on.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (on.size === 2) { const [a, b] = [...on.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom?.(d / gap, 1); gap = d; moved = 99; } else drag?.(dx, dy, e.pointerType); });
  const up = e => { if (!on.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved < 8 && !on.size) { const r = c.getBoundingClientRect(); tap?.(e.clientX - r.left, e.clientY - r.top); } else if (!on.size) end?.(); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.shiftKey && !plate.wheel) return; e.preventDefault(); zoom?.(Math.exp(-e.deltaY * .0016), 1); }, { passive: false });
}

// what view-tools.js needs to know to turn a plate, bring it closer and read it
export function read(plate, o) {
  const box = () => plate.host.getBoundingClientRect(), start = { yaw: plate.cam.yaw };
  plate.view = { el: plate.host, canTurn: !!o.turn, turn: o.turn, zoom: o.zoom, reset() { o.reset?.(); }, get moved() { return o.moved?.() ?? (Math.abs(plate.near - 1) > .02 || Math.abs(plate.cam.yaw - start.yaw) > .5); },
    frame() { const r = box(); return { left: r.left, top: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; },
    list() { const r = box(), seen = new Set(); return o.items().filter(i => i.x > -8 && i.y > -8 && i.x < r.width + 8 && i.y < r.height + 8 && !seen.has(i.t) && seen.add(i.t)).map(i => ({ rank: 1, w: 2 * (i.r || 16), h: 2 * (i.r || 16), ...i, x: r.left + i.x, y: r.top + i.y })); },
    focus(l) { const f = this.frame(), at = o.at?.() || [f.w / 2, f.h / 2], X = f.left + at[0], Y = f.top + at[1]; let best = null, d = 1e9; for (const i of l) { const q = Math.hypot(i.x - X, i.y - Y) * i.rank; if (q < d) { d = q; best = i; } } return { x: X, y: Y, best }; },
    bring: i => o.bring?.(i) ?? false, under(e) { let best = null, d = 1e9; for (const i of this.list()) { const q = Math.hypot(i.x - e.clientX, i.y - e.clientY); if (q < Math.max(16, i.w / 2) && q < d) { d = q; best = i; } } return best; } };
  plate.gone = registerView(plate.host, plate.view); return plate.view;
}
