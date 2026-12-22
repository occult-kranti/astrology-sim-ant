// stage.js — one small 3D stage shared by every instrument on the site.
// Rules it keeps: one live canvas per page, pixel ratio 1.5 at most, no
// smoothing on phones, a frame only when something moves, half speed when it
// drifts by itself, softer picture after a run of slow frames, nothing at all
// while it is off screen. Labels are real buttons, so they can be tapped,
// read aloud and reached from a keyboard.
import * as THREE from '../../lib/three.module.min.js';
import { registerView } from '../view-registry.js';
export { THREE };
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = () => Math.min(screen.width, screen.height) < 620 || matchMedia('(pointer: coarse)').matches;
let live = null;

export function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
export const cssColor = (name, fallback = '#ffffff', el = document.body) => { const v = getComputedStyle(el).getPropertyValue(name).trim(); return v || fallback; };

export function createStage(host, { fov = 42, dist = 5, min = 2.2, max = 12, yaw = .6, pitch = .35, target = [0, 0, 0], pitchLimit = [-1.45, 1.45], label = '3D view. Drag to turn it.', touchAll = false, wheel = false, onFrame = null, onLost = null } = {}) {
  live?.destroy(); 
  host.classList.add('stage'); if (touchAll) host.classList.add('is-3d-touch');
  const small = phone();
  const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' });
  let ratio = Math.min(devicePixelRatio || 1, 1.5); renderer.setPixelRatio(ratio); renderer.setClearColor(0, 0);
  const canvas = renderer.domElement; canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label);
  const layer = document.createElement('div'); layer.className = 'stage-lb';
  host.prepend(canvas, layer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, .02, 400);
  const S = { yaw, pitch, dist, inside: false, tx: target[0], ty: target[1], tz: target[2] }, goal = { ...S };
  const labels = []; let W = 1, H = 1, need = 3, raf = 0, last = 0, seen = true, dead = false, slow = 0, frames = 0, spin = 0, moved = performance.now();
  const v = new THREE.Vector3(), camPos = new THREE.Vector3();

  const api = { THREE, scene, camera, host, canvas, renderer, labels, small, get state() { return S; }, goal,
    poke(n = 2) { need = Math.max(need, n); if (!raf && !dead) raf = requestAnimationFrame(tick); },
    look(o, now = false) { Object.assign(goal, o); if (now || reduced()) Object.assign(S, o); moved = performance.now(); api.poke(); },
    spin(x) { spin = reduced() ? 0 : x; api.poke(); },
    label({ html, pos, color = '#fff', cls = '', title = '', note = null, onClick = null, facing = null, dim = null }) {
      const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.style.setProperty('--c', color); if (title) b.setAttribute('aria-label', title);
      if (onClick) b.onclick = e => { e.stopPropagation(); onClick(e); }; else b.tabIndex = -1;
      layer.append(b); const l = { b, pos, facing, dim, note, title: title || b.textContent, w: 0, h: 0, on: true }; labels.push(l); api.poke(); return l;
    },
    clearLabels() { labels.length = 0; layer.textContent = ''; },
    destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } }); renderer.dispose(); renderer.forceContextLoss?.(); canvas.remove(); layer.remove(); if (live === api) live = null; gone?.(); api.onDestroy?.(); },
  };
  // what view-tools.js needs to know to turn it, bring it closer and read it
  let gone = null; const start = { ...S }, D = Math.PI / 180, box = () => host.getBoundingClientRect(), world = new THREE.Vector3();
  const item = l => { const r = l.b.getBoundingClientRect(), n = l.b.classList.contains('is-house') && /^\d+$/.test(l.title) ? `House ${l.title}` : l.title; return { ...(typeof l.note === 'function' ? l.note() : l.note || {}), t: n, l, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, rank: l.b.classList.contains('is-planet') ? 1 : 1.35 }; };
  api.view = { get el() { return host; }, canTurn: true, turn(d, now) { goal.yaw += d * D; if (now || reduced()) S.yaw = goal.yaw; moved = performance.now(); spin = 0; api.poke(); }, zoom: f => zoom(f), reset() { api.look({ yaw: start.yaw, pitch: start.pitch, dist: start.dist, tx: start.tx, ty: start.ty, tz: start.tz }); },
    get moved() { return Math.abs(goal.dist - start.dist) > .02 || Math.abs(Math.sin((goal.yaw - start.yaw) / 2)) > .01 || Math.abs(goal.pitch - start.pitch) > .01; },
    frame() { const r = box(); return { left: r.left, top: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, list: () => labels.filter(l => l.shown === 1 && l.o !== .28 && l.title).map(item),
    focus(list) { const f = this.frame(); let best = null, d = 1e9; for (const i of list) { const q = Math.hypot((i.x - f.cx) * .8, i.y - f.cy) * i.rank; if (q < d) { d = q; best = i; } } return { x: f.cx, y: f.cy, best }; },
    bring(i) { if (S.inside || api.outside !== undefined || !i.l) return false; const p = i.l.pos(world); if (!p) return false; const to = Math.atan2(p.x - S.tx, p.z - S.tz); api.look({ yaw: goal.yaw + ((to - goal.yaw + Math.PI * 3) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI }); return true; },
    under(e) { const b = e.target.closest?.('.stage-lb button'), l = b && labels.find(q => q.b === b); return l ? item(l) : null; } };
  const size = () => { const r = host.getBoundingClientRect(); W = Math.max(2, r.width); H = Math.max(2, r.height); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); for (const l of labels) l.w = 0; api.poke(); };
  const place = () => {
    if (S.inside) { camera.position.set(0, 0, 0); v.set(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch)); camera.lookAt(v); }
    else { const c = Math.cos(S.pitch), d = S.dist * (camera.aspect < 1 ? Math.min(1.5, .55 + .45 / camera.aspect) : 1); camera.position.set(S.tx + Math.sin(S.yaw) * c * d, S.ty + Math.sin(S.pitch) * d, S.tz + Math.cos(S.yaw) * c * d); camera.lookAt(S.tx, S.ty, S.tz); }
    camera.updateMatrixWorld(); camera.getWorldPosition(camPos);
  };
  const draw = () => {
    for (const l of labels) {
      const p = l.pos(v); if (!p || l.on === false) { if (l.shown !== 0) { l.b.style.display = 'none'; l.shown = 0; } continue; }
      const back = l.facing ? l.facing(p, camPos) : false; v.copy(p).project(camera);
      const vis = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      if (!vis) { if (l.shown !== 0) { l.b.style.display = 'none'; l.shown = 0; } continue; }
      if (l.shown !== 1) { l.b.style.display = ''; l.shown = 1; }
      if (!l.w) { l.w = l.b.offsetWidth; l.h = l.b.offsetHeight; }
      const x = (v.x * .5 + .5) * W - l.w / 2, y = (-v.y * .5 + .5) * H - l.h / 2; l.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      const o = back ? .28 : 1; if (l.o !== o) { l.b.style.opacity = o; l.o = o; }
    }
    renderer.render(scene, camera);
  };
  function tick(t) {
    raf = 0; if (dead || !seen || document.hidden) return;
    const dt = Math.min(100, t - (last || t)), drifting = spin && t - moved > 2500 && !drag; 
    if (drifting && need <= 0 && dt < 30) { raf = requestAnimationFrame(tick); return; } // half speed on its own
    last = t; const k = 1 - Math.exp(-dt / 90); let busy = false;
    if (drifting) { goal.yaw += spin * dt / 1000; S.yaw = goal.yaw; busy = true; }
    for (const q of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz']) { const e = goal[q] - S[q]; if (Math.abs(e) > 1e-4) { S[q] += e * k; busy = true; } else S[q] = goal[q]; }
    if (onFrame?.(t, dt, api) || api.onFrame?.(t, dt, api)) busy = true;
    place(); draw(); frames++;
    if (busy && dt > 45 && dt < 100 && frames > 10) { if (++slow > 14 && ratio > .8) { ratio = Math.max(.75, ratio * .8); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); slow = 0; } } else slow = Math.max(0, slow - 1);
    if (busy) api.view.onMove?.();
    need--; if (busy || need > 0 || spin) raf = requestAnimationFrame(tick); else last = 0;
  }
  // turning by hand: one finger or mouse turns, two fingers or the buttons zoom
  let drag = null; const pts = new Map(); let pinch = 0;
  const zoom = f => { if (S.inside) { camera.fov = Math.max(28, Math.min(90, camera.fov / f)); camera.updateProjectionMatrix(); api.poke(); } else api.look({ dist: Math.max(min, Math.min(max, goal.dist / f)) }); };
  api.zoom = zoom;
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, far: 0 }; } else { drag = null; const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = performance.now();
    if (pts.size >= 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy); const s = S.inside ? -.0042 : -.0075;
    if (api.onDrag?.(dx, dy)) return; goal.yaw += dx * s; goal.pitch = Math.max(pitchLimit[0], Math.min(pitchLimit[1], goal.pitch + dy * (S.inside ? .0042 : .0055))); S.yaw = goal.yaw; S.pitch = goal.pitch; api.poke(); });
  const up = e => { const tap = drag && drag.far < 8 && e.type === 'pointerup'; pts.delete(e.pointerId); pinch = 0; drag = null; if (tap) api.onTap?.(e); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (!wheel && !e.ctrlKey) return; e.preventDefault(); if (api.onWheel?.(e)) return; zoom(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  canvas.addEventListener('keydown', e => { const m = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (api.onKey?.(e)) { e.preventDefault(); return; } if (m) { e.preventDefault(); api.look({ yaw: goal.yaw + m[0], pitch: Math.max(pitchLimit[0], Math.min(pitchLimit[1], goal.pitch + m[1])) }); } else if (e.key === '+' || e.key === '=') zoom(1.15); else if (e.key === '-') zoom(.87); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) { api.destroy(); onLost?.(); } });
  const io = new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) api.poke(); }, { rootMargin: '60px' }); io.observe(host);
  const ro = new ResizeObserver(size); ro.observe(host);
  const vis = () => { if (!document.hidden) { last = 0; api.poke(); } }; document.addEventListener('visibilitychange', vis);
  size(); live = api; api.poke(); gone = registerView(host, api.view); return api;
}

// ---- shared pieces -------------------------------------------------------
const TEX = {};
export function glowTexture() { if (TEX.glow) return TEX.glow.clone(); const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return TEX.glow = new THREE.CanvasTexture(c); }
export function glow(color, scale, opacity = .55) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(scale); return s; }
// Little painted globes. Illustrative surfaces, drawn here, not photographs.
const seedRand = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const PAL = { Sun: ['#ffd35c', '#ff9a2e', '#fff0a8'], Moon: ['#d9dcec', '#a4a9c4', '#f6f7ff'], Mercury: ['#8fd8c9', '#4f9f92', '#c9fff4'], Venus: ['#ffc4d8', '#f08cb2', '#fff0f5'], Mars: ['#f0684f', '#a93a2a', '#ffb39c'], Jupiter: ['#d9c7ff', '#9a7be0', '#fff2df'], Saturn: ['#e6c78e', '#b78c4c', '#fbe8c2'], Uranus: ['#8fe0ff', '#4db4dc', '#d8f6ff'], Neptune: ['#8ea0ff', '#4d5fd0', '#cfd6ff'], Pluto: ['#cfa2ea', '#8c5cb0', '#f0dcff'] };
export function planetTexture(name) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), [a, b, hi] = PAL[name] || PAL.Moon, rnd = seedRand(name.length * 7919 + name.charCodeAt(0)); g.fillStyle = a; g.fillRect(0, 0, 256, 128);
  if (/Jupiter|Saturn|Uranus|Neptune|Venus/.test(name)) { for (let y = 0; y < 128; y += 3) { g.globalAlpha = .12 + rnd() * (name === 'Jupiter' ? .5 : .25); g.fillStyle = rnd() > .5 ? b : hi; g.fillRect(0, y, 256, 2 + rnd() * 5); } if (name === 'Jupiter') { g.globalAlpha = .9; g.fillStyle = '#e8775c'; g.beginPath(); g.ellipse(170, 82, 17, 8, 0, 0, 7); g.fill(); } }
  else for (let i = 0; i < 90; i++) { const x = rnd() * 256, y = rnd() * 128, r = 2 + rnd() * rnd() * 14; g.globalAlpha = .1 + rnd() * .25; g.fillStyle = rnd() > .45 ? b : hi; for (const dx of [-256, 0, 256]) { g.beginPath(); g.arc(x + dx, y, r, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function planetMesh(name, r, small) {
  const seg = small ? 20 : 32, m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg / 2), name === 'Sun' ? new THREE.MeshBasicMaterial({ map: planetTexture(name) }) : new THREE.MeshLambertMaterial({ map: planetTexture(name) }));
  if (name === 'Saturn') { const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 2.15, 48), new THREE.MeshBasicMaterial({ color: '#e6cb95', side: THREE.DoubleSide, transparent: true, opacity: .75 })); ring.rotation.x = 1.25; m.add(ring); }
  return m;
}
export const lineFrom = (pts, color, opacity = 1, closed = false) => { const g = new THREE.BufferGeometry().setFromPoints(pts), M = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }); return closed ? new THREE.LineLoop(g, M) : new THREE.Line(g, M); };
