// dim.js — gives every calculated chart wheel a 3D twin. The flat wheel stays
// one tap away and stays the reference; your choice is remembered.
import { store } from './chrome.js';
import { CHARTS } from '../core/chart.js';
import { allAspects } from '../core/aspects.js';

const KEY = 'wb:dim'; let current = null;
const want = () => store.get(KEY, '3d') === '3d' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

async function open(host, svg, btn) {
  const [{ buildSphere }, stage] = await Promise.all([import('./three/sphere.js'), import('./three/stage.js')]);
  if (!stage.hasWebGL() || !svg.isConnected) return false;
  current?.close();
  const { chart, aspects } = CHARTS.get(svg.dataset.cid), box = document.createElement('div'); box.className = 'stage dim-stage';
  svg.style.display = 'none'; svg.after(box); btn.textContent = 'Flat'; btn.setAttribute('aria-pressed', 'true');
  const pick = async n => (await import('./planet-card.js')).openPlanet(n, chart), sign = async i => (await import('./sign-card.js')).openSign(i);
  let api; const close = () => { api?.destroy(); box.nextElementSibling?.classList.contains('stage-bar') && box.nextElementSibling.remove(); box.remove(); svg.style.display = ''; btn.textContent = '3D'; btn.setAttribute('aria-pressed', 'false'); if (current?.box === box) current = null; };
  current = { box, close };
  try { api = buildSphere(box, chart, aspects?.length ? aspects : allAspects(chart.planets), { onPick: pick, onSign: sign, stars: true }); api.onDestroy = () => { if (current?.box === box) close(); }; } catch (e) { console.warn('3D chart:', e.message); close(); return false; }
  const bar = document.createElement('div'); bar.className = 'stage-bar is-under'; bar.innerHTML = '<button type="button" data-a="in" aria-label="Closer">+</button><button type="button" data-a="out" aria-label="Further">−</button><button type="button" data-a="look" aria-pressed="false">Stand inside</button>'; box.after(bar);
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'look') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); api.inside(on); } else api.zoom(b.dataset.a === 'in' ? 1.25 : .8); };
  return true;
}
function dress(svg) {
  if (svg.dataset.dim || !CHARTS.get(svg.dataset.cid)?.chart?.cusps || !svg.parentElement) return; svg.dataset.dim = '1';
  const host = svg.parentElement; host.classList.add('dim-host');
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dim-btn'; btn.textContent = '3D'; btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Switch between the 3D globe and the flat chart'); host.append(btn);
  btn.onclick = async () => { const on = btn.getAttribute('aria-pressed') !== 'true'; store.set(KEY, on ? '3d' : 'flat'); if (on) { btn.textContent = 'Opening…'; if (!await open(host, svg, btn)) btn.textContent = 'No 3D here'; } else current?.close(); };
  if ((+svg.getAttribute('viewBox')?.split(' ')[2] || 0) >= 500 && want()) { const io = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; io.disconnect(); if (!current || !document.contains(current.box)) open(host, svg, btn); }, { rootMargin: '120px' }); io.observe(svg); }
}
export function watchCharts(main) {
  const scan = () => main.querySelectorAll('svg.chart-wheel:not([data-dim])').forEach(dress); scan();
  let t = 0; new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; scan(); if (current && !document.contains(current.box)) current = null; }, 60); }).observe(main, { childList: true, subtree: true });
}
