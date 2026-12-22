// view-tools.js — one set of hands for every chart, calendar and 3D view:
// turn it all the way round, come closer, step back, fill the screen, and an
// (i) that opens a note on whatever is in front of you and keeps up with you.
// Nothing here changes the drawing itself: a flat chart is turned with a
// browser animation, so saving, printing and copying it still give the original.
import { views } from './view-registry.js';
import { explain } from '../core/explain-view.js';
import { ABOUT } from '../core/data/view-notes.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = () => innerWidth < 700, D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const ico = d => `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = { left: ico('<path d="M5 12a7.5 7.5 0 1 1 2.6 5.7"/><path d="M4.2 7.6 5 12l4.3-1.2"/>'), right: ico('<path d="M19 12a7.5 7.5 0 1 0-2.6 5.7"/><path d="M19.8 7.6 19 12l-4.3-1.2"/>'), out: ico('<path d="M6 12h12"/>'), in: ico('<path d="M6 12h12M12 6v12"/>'), full: ico('<path d="M5 9.5V5h4.500M19 9.500V5h-4.500M5 14.500V19h4.500M19 14.500V19h-4.500"/>'), back: ico('<path d="M9.500 5v4.500H5M14.500 5v4.500H19M9.500 19v-4.500H5M14.500 19v-4.500H19"/>'), home: ico('<circle cx="12" cy="12" r="7.500"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/>'), info: '<i aria-hidden="true">i</i>' };
const ITEM = 'title,[aria-label],[data-el],[data-tip]', labelOf = e => e.localName === 'title' ? e.textContent : e.getAttribute('aria-label') || e.getAttribute('data-tip') || (e.querySelector(':scope > title')?.textContent) || e.getAttribute('data-el');

// ---- a flat chart: turned and enlarged about its own middle ------------------
class Flat {
  constructor(svg) {
    this.svg = svg; this.s = 1; this.a = 0; this.x = this.y = 0; this.goal = { s: 1, a: 0, x: 0, y: 0 }; this.host = svg.parentElement; const b = svg.getBoundingClientRect(), ratio = b.width / b.height;
    this.round = ratio > .86 && ratio < 1.16; this.canTurn = ratio < 2.3 && ratio > .42; const V = svg.viewBox?.baseVal?.width || b.width; this.disc = this.round && [...svg.querySelectorAll('circle')].some(c => +c.getAttribute('r') > V * .33); this.square = !!svg.closest('#hs-map, #km-square, .rasi-chart, .geo-chart'); this.own = !!svg.closest('[data-own-view],.ag-map-stage'); this.hands();
  }
  get el() { return this.svg; }
  get moved() { return this.s !== 1 || this.a % 360 !== 0; }
  size() { const s = this.svg; return [s.clientWidth || s.parentElement.clientWidth, s.clientHeight || 1]; }
  apply() {
    const [w, h] = this.size(), a = this.a * D, c = Math.cos(a), n = Math.sin(a), fit = this.disc ? 1 : this.square ? Math.min(1, w / (Math.abs(w * c) + Math.abs(h * n)), h / (Math.abs(w * n) + Math.abs(h * c))) : Math.min(1, w / Math.hypot(w * c, h * n), h / Math.hypot(w * n, h * c)), k = this.s * fit; this.k = k;
    if (this.host.style.getPropertyValue('--vt-turn') !== `${-this.a}deg`) { this.host.style.setProperty('--vt-turn', `${-this.a}deg`); this.host.classList.toggle('vt-turned', this.a % 360 !== 0); }
    if (this.s === 1 && this.a % 360 === 0) { this.an?.cancel(); this.an = null; return; }
    const pad = this.s === 1 ? 26 : 2, inv = (X, Y) => { X -= this.x; Y -= this.y; return `${((X * c + Y * n) / k + w / 2).toFixed(1)}px ${((-X * n + Y * c) / k + h / 2).toFixed(1)}px`; }, W = w / 2 + pad, H = h / 2 + pad;
    const f = { transform: `translate(${this.x.toFixed(2)}px,${this.y.toFixed(2)}px) rotate(${this.a.toFixed(3)}deg) scale(${k.toFixed(4)})`, clipPath: this.disc && this.s === 1 ? 'circle(calc(50% + 12px))' : `polygon(${inv(-W, -H)},${inv(W, -H)},${inv(W, H)},${inv(-W, H)})` };
    if (!this.an) { this.an = this.svg.animate([f, f], { duration: 1000, fill: 'both' }); this.an.pause(); this.an.currentTime = 1; } else this.an.effect.setKeyframes([f, f]);
  }
  set(o, now) { Object.assign(this.goal, o); const [w, h] = this.size(), g = this.goal, mx = w / 2 * (g.s - 1) + w * .12 * (g.s > 1), my = h / 2 * (g.s - 1) + h * .12 * (g.s > 1); g.x = clamp(g.x, -mx, mx); g.y = clamp(g.y, -my, my); this.host.classList.toggle('vt-near', g.s > 1.01); if (now || calm()) { Object.assign(this, g); this.apply(); this.onMove?.(); } else this.run(); }
  run() { if (this.raf) return; let last = 0; const go = t => { this.raf = 0; const dt = Math.min(60, t - (last || t - 16)), k = 1 - Math.exp(-dt / 75), g = this.goal; last = t; let on = false; if (this.fling) { g.a += this.fling * dt; this.fling *= Math.exp(-dt / 420); if (Math.abs(this.fling) < .004) this.fling = 0; else on = true; } for (const q of ['s', 'a', 'x', 'y']) { const e = g[q] - this[q]; if (Math.abs(e) > (q === 's' ? .002 : .05)) { this[q] += e * k; on = true; } else this[q] = g[q]; } this.apply(); this.onMove?.(); if (on && this.svg.isConnected) this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go); }
  turn(d, now) { this.fling = 0; this.set({ a: this.goal.a + d }, now); }
  zoom(f, at) { const g = this.goal, s = clamp(g.s * f, 1, 8), k = s / g.s; let { x, y } = g; if (at) { const b = this.frame(), px = at[0] - b.cx, py = at[1] - b.cy; x = px - (px - x) * k; y = py - (py - y) * k; } else { x *= k; y *= k; } if (s === 1) x = y = 0; this.set({ s, x, y }); }
  reset() { this.fling = 0; const a = Math.round(this.goal.a / 360) * 360; this.set({ s: 1, x: 0, y: 0, a }); }
  // where the drawing would sit if nobody had touched it
  frame() { const [w, h] = this.size(), b = this.svg.getBoundingClientRect(), cx = b.left + b.width / 2 - (this.an ? this.x : 0), cy = b.top + b.height / 2 - (this.an ? this.y : 0); return { cx, cy, w, h, left: cx - w / 2, top: cy - h / 2 }; }
  list() {
    const f = this.frame(), seen = new Set(), out = []; for (const e of this.svg.querySelectorAll(ITEM)) { const t = labelOf(e)?.trim(), n = e.localName === 'title' ? e.parentElement : e; if (!t || n === this.svg || seen.has(t)) continue; const b = n.getBoundingClientRect(); if (!b.width && !b.height || b.width > f.w * .62 * this.s && b.height > f.h * .62 * this.s) continue; seen.add(t); out.push({ t, n, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, rank: /aspect|sextile|trine|square|conjunct|oppos/i.test(t) ? 2 : /catalogue|cusp/i.test(t) ? 1.5 : 1 }); }
    if (out.length < 3) for (const n of this.svg.querySelectorAll('text')) { const t = n.textContent.trim(); if (!t || seen.has(t) || t.length < 2 && !explain(t)?.text) continue; const b = n.getBoundingClientRect(); if (!b.width) continue; seen.add(t); out.push({ t, n, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, rank: 1 }); }
    return out;
  }
  // round and whole: the thing at the top, under the pointer. Otherwise: the middle.
  focus(list) { const f = this.frame(); if (this.round && this.s < 1.15) return { x: f.cx, y: f.top + 4, up: true, best: near(list.filter(i => Math.hypot(i.x - f.cx, i.y - f.cy) > f.w * .16), i => Math.abs(Math.atan2(i.x - f.cx, f.cy - i.y)) / D + i.rank * 6 - (Math.hypot(i.x - f.cx, i.y - f.cy) / f.w) * 6) }; return { x: f.cx, y: f.cy, best: near(list.filter(i => inside(i, f)), i => Math.hypot(i.x - f.cx, i.y - f.cy) * (.7 + i.rank * .3)) }; }
  bring(i) { const f = this.frame(); if (this.round && this.s < 1.15) { this.turn(-Math.atan2(i.x - f.cx, f.cy - i.y) / D); return true; } if (this.s > 1.1) { this.set({ x: this.goal.x + f.cx - i.x, y: this.goal.y + f.cy - i.y }); return true; } return false; }
  hands() {
    if (this.own) return; const s = this.svg, on = new Map(); let g = null, far = 0; this.host.classList.add(this.round ? 'vt-round' : 'vt-flat');
    const pair = () => { const [a, b] = [...on.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), t: Math.atan2(b[1] - a[1], b[0] - a[0]) / D, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    s.addEventListener('pointerdown', e => { if (e.button) return; on.set(e.pointerId, [e.clientX, e.clientY]); this.fling = 0; if (on.size === 1) { far = 0; const f = this.frame(); g = { x: e.clientX, y: e.clientY, f, at: performance.now(), v: 0 }; } else { far = 99; g = { p: pair(), f: this.frame() }; } });
    const move = e => { if (!on.has(e.pointerId) || !g) return; const was = on.get(e.pointerId); on.set(e.pointerId, [e.clientX, e.clientY]);
      if (on.size >= 2 && g.p) { const q = pair(), p = g.p; let t = q.t - p.t; if (t > 180) t -= 360; if (t < -180) t += 360; this.zoom(q.d / p.d, [q.x, q.y]); if (this.goal.s > 1) this.set({ x: this.goal.x + q.x - p.x, y: this.goal.y + q.y - p.y }, true); if (this.canTurn) this.turn(t, true); g.p = q; e.preventDefault(); return; }
      if (g.p) return; far += Math.abs(e.clientX - was[0]) + Math.abs(e.clientY - was[1]); if (far < 7) return; if (!g.held) { g.held = true; try { s.setPointerCapture(e.pointerId); } catch { /* fine */ } s.style.cursor = 'grabbing'; }
      if (this.goal.s > 1.01) this.set({ x: this.goal.x + e.clientX - was[0], y: this.goal.y + e.clientY - was[1] }, true);
      else if (this.round) { const f = g.f, A = Math.atan2(was[1] - f.cy, was[0] - f.cx), B = Math.atan2(e.clientY - f.cy, e.clientX - f.cx); let t = (B - A) / D; if (t > 180) t -= 360; if (t < -180) t += 360; const now = performance.now(); g.v = g.v * .6 + t / Math.max(8, now - g.at) * .4; g.at = now; this.turn(t, true); } };
    const up = e => { if (!on.delete(e.pointerId)) return; if (g?.held) { s.style.cursor = ''; if (this.round && this.goal.s <= 1.01 && e.type === 'pointerup' && performance.now() - g.at < 60 && Math.abs(g.v) > .05 && !calm()) { this.fling = clamp(g.v, -.6, .6); this.run(); } this.still = performance.now(); } if (!on.size) g = null; else if (on.size === 1) g = null; };
    s.addEventListener('pointermove', move); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    s.addEventListener('click', e => { if (performance.now() - (this.still || -999) < 60) { e.stopPropagation(); e.preventDefault(); } }, true);
    s.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && this.goal.s <= 1.01) return; e.preventDefault(); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .008 : .0014)), [e.clientX, e.clientY]); }, { passive: false });
    let tap = 0; s.addEventListener('dblclick', e => { if (performance.now() - tap < 50) return; e.preventDefault(); this.goal.s > 2.4 ? this.reset() : this.zoom(1.9, [e.clientX, e.clientY]); });
  }
  under(e) { const n = e.target.closest?.('[aria-label],[data-el],[data-tip]') || e.target.closest?.('g'); if (!n || !this.svg.contains(n) || n === this.svg) return null; const t = labelOf(n) || n.querySelector(':scope > title')?.textContent; if (!t) return null; const b = n.getBoundingClientRect(); return { t: t.trim(), n, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }
}
const near = (l, f) => { let b = null, d = 1e9; for (const i of l) { const q = f(i); if (q < d) { d = q; b = i; } } return b; }, inside = (i, f) => i.x > f.left && i.x < f.left + f.w && i.y > f.top && i.y < f.top + f.h;

// ---- a calendar or table set in type: it grows, and each entry can be read ----
class Sheet {
  constructor(host, item, note) { this.el = this.host = host; this.item = item; this.note = note; this.s = 1; }
  get moved() { return this.s !== 1; }
  zoom(f) { this.s = clamp(this.s * f, .7, 2.4); if (Math.abs(this.s - 1) < .06) this.s = 1; this.host.style.zoom = this.s === 1 ? '' : this.s.toFixed(3); this.onMove?.(); }
  reset() { this.s = 1; this.zoom(1); }
  frame() { const b = this.host.getBoundingClientRect(); return { left: b.left, top: b.top, w: b.width, h: b.height, cx: b.left + b.width / 2, cy: b.top + b.height / 2 }; }
  list() { return [...this.host.querySelectorAll(this.item)].map(n => { const b = n.getBoundingClientRect(); return { ...this.read(n), n, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }).filter(i => i.w); }
  read(n) { return this.note(n); }
  focus(l) { const y = innerHeight * .42, f = this.frame(); return { x: f.cx, y, best: near(l, i => Math.abs(i.y - y) + Math.abs(i.x - f.cx) * .2) }; }
  bring(i) { i.n.scrollIntoView({ block: 'center', inline: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); return true; }
  under(e) { const n = e.target.closest?.(this.item); if (!n || !this.host.contains(n)) return null; const b = n.getBoundingClientRect(); return { ...this.read(n), n, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }
}
const line = s => String(s || '').replace(/\s+/g, ' ').trim();
const SHEETS = [
  ['#weekThis, #weekNext', '.home-day-entry', n => { const l = (n.innerText || '').split('\n').map(line).filter(x => x && !/^[↗→+]$/.test(x)), k = l.findIndex(x => /moon|quarter|gibbous|crescent|eclipse/i.test(x)), head = l.slice(0, Math.max(1, k)).join(' '); return { t: head, title: head, text: `${l.slice(Math.max(1, k), Math.max(1, k) + 3).join('. ')}. ${explain(l[k] || '')?.text || ''}` }; }],
  ['.ct-calendar-grid', '.ct-calendar', n => ({ t: line(n.querySelector('h3,h4,h5,strong,b')?.textContent || n.textContent.slice(0, 40)), extra: line(n.querySelector('[data-exact-date],.ct-calendar-date,output,time,p')?.textContent) })],
  ['#atlas-matrix tbody, #nw-calendars tbody', 'tr', n => ({ t: line(n.cells?.[0]?.firstChild?.textContent || n.cells?.[0]?.textContent), extra: line(n.cells?.[1]?.textContent) })],
];

// ---- the note ---------------------------------------------------------------
let live = null, card, ring, tip;
function note() {
  if (card) return; card = el('aside', 'vt-note', '<button type="button" class="vt-x" aria-label="Close the notes">×</button><h3></h3><p></p><div class="vt-row"><button type="button" class="vt-prev" aria-label="The one before">‹</button><button type="button" class="vt-next" aria-label="The next one">›</button><button type="button" class="vt-more" hidden>Read more</button></div>'); card.setAttribute('role', 'status'); card.hidden = true;
  ring = el('span', 'vt-ring'); tip = el('span', 'vt-tip'); ring.hidden = tip.hidden = true; ring.setAttribute('aria-hidden', 'true'); tip.setAttribute('aria-hidden', 'true'); document.body.append(ring, tip, card);
  card.querySelector('.vt-x').onclick = () => info(live, false); card.querySelector('.vt-prev').onclick = () => step(-1); card.querySelector('.vt-next').onclick = () => step(1);
  card.querySelector('.vt-more').onclick = async () => { const o = live?.open; if (!o) return; if (o.planet) (await import('./planet-card.js')).openPlanet(o.planet); else if (o.sign !== undefined) (await import('./sign-card.js')).openSign(o.sign); else if (o.house) location.href = new URL('../../../pages/houses.html', import.meta.url).href; else if (o.href) location.href = o.href; };
  addEventListener('scroll', () => live && settle(), { passive: true, capture: true }); addEventListener('resize', () => live && settle());
}
let due = 0; const settle = () => { if (!due) due = requestAnimationFrame(() => { due = 0; if (live) show(); }); };
function write(v, i) {
  const x = i?.title ? i : i ? explain(i.t, i.extra) : null, a = v.about || {}, o = x || { title: a.title || 'This drawing', text: a.text || '' }; 
  if (x && a.more && x.open?.planet && !x.told) { x.told = true; x.text += ' ' + a.more; } const key = o.title + o.text; if (card.dataset.k !== key) { card.dataset.k = key; card.querySelector('h3').textContent = o.title; const p = card.querySelector('p'); p.textContent = o.text || ''; p.hidden = !o.text; }
  v.open = o.open && Object.keys(o.open).length ? o.open : null; card.querySelector('.vt-more').hidden = !v.open;
}
function show() {
  const v = live, w = v.w; if (!v.bar.isConnected || !w.el.isConnected) return info(v, false);
  const f = w.frame(), here = f.top < innerHeight - 90 && f.top + f.h > 90; card.hidden = !here && !card.classList.contains('is-flow'); if (!here) { ring.hidden = tip.hidden = true; return; }
  const list = v.list = w.list(), at = w.focus(list); let i = v.held && list.find(q => q.t === v.held); if (v.intro) i = null; else if (!i) i = at.best; if (!i && !v.intro && !list.length) i = null; v.at = i; write(v, i);
  tip.hidden = !(at.up && i && !v.held && !v.intro); if (!tip.hidden) tip.style.transform = `translate(${at.x}px,${at.y}px)`;
  ring.hidden = !i || w.sheet || !inside({ x: i.x, y: i.y }, { left: f.left - 20, top: f.top - 20, w: f.w + 40, h: f.h + 40 }); if (i) { const r = clamp(Math.max(i.w || 26, i.h || 26) / 2 + 5, 15, 46); ring.style.cssText = `width:${2 * r}px;height:${2 * r}px;transform:translate(${i.x - r}px,${i.y - r}px)`; }
  const low = narrow(), flow = low && !w.sheet && !fullOn; card.classList.toggle('is-low', low && !flow); card.classList.toggle('is-flow', flow); const spot = flow ? (v.bar.matches('.is-over') ? v.host : v.bar) : null;
  if (spot ? spot.nextElementSibling !== card : card.parentElement !== document.body) { if (spot) spot.after(card); else document.body.append(card); if (spot && v.fresh) { v.fresh = false; const r = card.getBoundingClientRect(), by = Math.min(r.bottom - innerHeight + 84, f.top - 74); if (by > 4) scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' }); } }
  if (low) { card.style.transform = ''; return; }
  const cw = card.offsetWidth, ch = card.offsetHeight, x = i ? i.x : f.cx, y = i ? i.y : f.cy, right = innerWidth - (f.left + f.w) > cw + 24, side = document.querySelector('.sidebar')?.getBoundingClientRect().right || 0, left = f.left - side > cw + 24; let X = right ? f.left + f.w + 14 : left ? f.left - cw - 14 : x > f.cx ? x - cw - 44 : x + 44, Y = clamp(y - ch / 2, 78, innerHeight - ch - 12); X = clamp(X, side + 8, innerWidth - cw - 10); card.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`;
}
function step(n) { const v = live; if (!v) return; const l = v.w.list().filter(i => i.rank === undefined || i.rank < 2), f = v.w.frame(); if (!l.length) return; if (v.w.round) l.sort((a, b) => Math.atan2(a.x - f.cx, f.cy - a.y) - Math.atan2(b.x - f.cx, f.cy - b.y)); const k = l.findIndex(i => i.t === v.at?.t), i = l[((k < 0 ? (n > 0 ? 0 : -1) : k + n) + l.length) % l.length]; v.intro = false; v.held = i.t; v.w.bring?.(i); settle(); }
function info(v, on = v !== live) {
  note(); if (live && live !== v) { live.bar.querySelector('.vt-i').setAttribute('aria-pressed', 'false'); live = null; } if (!v) return; v.bar.querySelector('.vt-i').setAttribute('aria-pressed', String(on));
  live = on ? v : null; document.documentElement.classList.toggle('vt-live', on); if (on) { v.intro = !!v.about?.text; v.held = null; v.fresh = true; show(); } else { card.hidden = ring.hidden = tip.hidden = true; }
}

// ---- the buttons --------------------------------------------------------------
const bars = new WeakMap(); let fullOn = null;
function dress(target, w, host, over) {
  if (w.own) { w.canTurn = false; w.zoom = null; w.reset = null; } const v = { w, host, over, about: aboutOf(target, host) }, turn = w.turn && w.canTurn !== false, b = el('div', `vt-bar${over ? ' is-over' : ''}`); b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Move this picture');
  const add = (cls, html, label, title = label) => { const q = el('button', cls, html); q.type = 'button'; q.setAttribute('aria-label', label); q.title = title; b.append(q); return q; };
  if (turn) { const l = add('vt-l', I.left, 'Turn left', 'Turn left. Hold to keep turning.'), all = add('vt-all', '360°', 'Turn all the way round'), r = add('vt-r', I.right, 'Turn right', 'Turn right. Hold to keep turning.'); hold(l, v, -1); hold(r, v, 1); all.setAttribute('aria-pressed', 'false'); all.onclick = () => round(v, all); }
  if (w.zoom) { add('vt-out', I.out, 'Farther').onclick = () => w.zoom(1 / 1.45); add('vt-in', I.in, 'Closer').onclick = () => w.zoom(1.45); }
  const home = add('vt-home', I.home, 'Back to the start'); home.hidden = true; home.onclick = () => { stop(v); v.held = null; w.reset(); }; if (!w.sheet) { const q = add('vt-full', I.full, 'Fill the screen'); q.onclick = () => full(v, host, q); }
  const i = add('vt-i', I.info, 'Notes on what you see'); i.setAttribute('aria-pressed', 'false'); i.onclick = () => info(v); v.bar = b; for (const t of ['click', 'pointerdown', 'pointerup', 'keydown']) b.addEventListener(t, e => { if (e.key !== 'Escape') e.stopPropagation(); }); if (w.sheet) host.before(b); else if (over && narrow()) { b.classList.replace('is-over', 'is-below'); host.after(b); } else host.append(b);
  w.onMove = () => { home.hidden = !w.moved; if (live === v) { v.intro = false; if (!v.stepping) settle(); } }; v.home = home;
  const look = e => { if (live !== v || e.pointerType === 'touch' && e.type === 'pointermove') return; if (e.type === 'pointermove' && e.buttons) { v.held = null; return; } const q = w.under?.(e); if (q) { v.intro = false; v.held = q.t; settle(); } }; w.el.addEventListener('pointermove', look); w.el.addEventListener('focusin', look);
  w.el.addEventListener('pointerdown', () => { stop(v); if (live === v) v.held = null; });
  w.el.addEventListener('click', e => { if (live !== v) return; const q = w.under?.(e); if (!q) return; e.preventDefault(); e.stopPropagation(); v.intro = false; v.held = q.t; settle(); }, true);
  bars.set(target, v); return v;
}
function hold(b, v, d) { let raf = 0, t0 = 0, last = 0, held = false; const go = t => { if (t - t0 > 240) { held = true; v.held = null; v.w.turn(d * Math.min(60, t - last) * .085, true); } last = t; raf = requestAnimationFrame(go); }, end = () => { cancelAnimationFrame(raf); raf = 0; }; b.onpointerdown = e => { if (e.button) return; stop(v); held = false; t0 = last = performance.now(); raf = requestAnimationFrame(go); }; b.onpointerup = b.onpointercancel = b.onpointerleave = end; b.onclick = () => { if (!held) { v.held = null; v.w.turn(d * 30); } held = false; }; b.oncontextmenu = e => e.preventDefault(); }
function stop(v) { if (v.going) { cancelAnimationFrame(v.going); v.going = 0; v.bar.querySelector('.vt-all')?.setAttribute('aria-pressed', 'false'); } }
function round(v, b) { if (v.going) return stop(v); v.held = null; if (calm()) { v.w.turn(90); return; } b.setAttribute('aria-pressed', 'true'); let last = 0, left = 360; const go = t => { const d = Math.min(left, Math.min(60, t - (last || t)) * .03); last = t; v.w.turn(d, true); left -= d; if (left > 0 && v.w.el.isConnected) v.going = requestAnimationFrame(go); else stop(v); }; v.going = requestAnimationFrame(go); }
function full(v, host, b) { const on = !host.classList.contains('vt-fullscreen'); if (fullOn && on) fullOn(); host.classList.toggle('vt-fullscreen', on); if (v.bar.matches('.is-below, .was-below')) { v.bar.className = on ? 'vt-bar is-over was-below' : 'vt-bar is-below'; on ? host.append(v.bar) : host.after(v.bar); } document.documentElement.classList.toggle('vt-lock', on); b.innerHTML = on ? I.back : I.full; b.setAttribute('aria-label', on ? 'Back to the page' : 'Fill the screen'); fullOn = on ? () => full(v, host, b) : null; if (!on) host.scrollIntoView({ block: 'nearest' }); v.w.apply?.(); dispatchEvent(new Event('resize')); if (live === v) settle(); }
addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (live) { const v = live; info(v, false); v.bar.querySelector('.vt-i').focus(); } else if (fullOn) fullOn(); });

const aboutOf = (t, host) => { for (const [sel, title, text, more] of ABOUT) if (t.matches?.(sel) || host.matches?.(sel) || host.closest?.(sel)) return { title, text, more }; return { title: t.getAttribute?.('aria-label')?.split(/[.;:]/)[0] || 'What you are looking at', text: 'Turn it, come closer, or point at any part to read about it.' }; };
const SKIP = '.cover *, .tailpiece, .starfield, [data-no-view], button *, a *, nav *, .mc-pair, dialog *, .cfl-under, .sky-inset-disc *, .fig-print-list *';
export function watchViews(main) {
  const small = new WeakSet(), tryOn = svg => { if (bars.has(svg) || svg.matches(SKIP)) return; const b = svg.getBoundingClientRect(); if (b.width < 230 || b.height < 110) return; const h = svg.parentElement; if (!h || h.closest('.stage')) return; h.querySelector(':scope > .vt-bar')?.remove(); const v = dress(svg, new Flat(svg), h, false); ro.observe(svg); v.svg = svg; };
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) tryOn(e.target); }, { rootMargin: '160px' }), ro = new ResizeObserver(es => { for (const e of es) { const v = bars.get(e.target); if (!v) continue; const gone = !e.target.getBoundingClientRect().width; v.bar.hidden = gone; if (gone && live === v) info(v, false); else if (!gone && !v.bar.isConnected && e.target.isConnected) e.target.parentElement.append(v.bar); if (v.w.an) v.w.apply(); } });
  const scan = () => { main.querySelectorAll('svg').forEach(s => { if (!small.has(s)) { small.add(s); io.observe(s); } else if (bars.has(s) && !bars.get(s).bar.isConnected) s.parentElement.append(bars.get(s).bar); });
    for (const [sel, item, text] of SHEETS) main.querySelectorAll(sel).forEach(h => { if (bars.has(h) || h.querySelectorAll(item).length < 4) return; const t = h.closest('table'), s = new Sheet(h, item, text); if (t) { s.host = t; } s.sheet = true; dress(h, s, t || h, false); });
    for (const [host, view] of views) if (!bars.has(view) && host.isConnected) { host.querySelector(':scope > .vt-bar')?.remove(); if (host.nextElementSibling?.matches('.vt-bar.is-below')) host.nextElementSibling.remove(); dress(view, view, host, true); } };
  scan(); let t = 0; new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; scan(); }, 120); }).observe(main, { childList: true, subtree: true }); addEventListener('wb:view', () => { if (!t) t = setTimeout(() => { t = 0; scan(); }, 30); });
}
