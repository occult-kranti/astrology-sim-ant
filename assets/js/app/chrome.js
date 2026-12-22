// chrome.js — the frame round every page: grouped side bar, top bar with the
// live sky, phone dock, page plate with its picture, page outline, and the
// "Connected" panel. shared.js calls mountFrame() and keeps the old exports.
import { GROUPS, ITEMS, byKey, groupById, childrenOf, itemForPath, related } from '../core/data/atlas-map.js';
import { artFor, artById } from '../core/data/art-credits.js';

const ROOT = new URL('../../../', import.meta.url).href.replace(/\/$/, '');
export const R = p => `${ROOT}/${String(p).replace(/^\//, '')}`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};

const P = {
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6"/>',
  calendar: '<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8"/><circle cx="9" cy="15" r="1.2"/><circle cx="15" cy="15" r="1.2"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9"/>',
  quill: '<path d="M20 3C12 4 7 9 6 17l-2 4M6 17c6 0 11-4 14-14M9.5 13.5l6-6"/>',
  seal: '<circle cx="12" cy="12" r="9"/><path d="M12 3l7.8 13.5H4.2zM12 21L4.2 7.5h15.6z"/>',
  lotus: '<path d="M12 20c-5 0-8.500-3-9-7 3 0 5 1 6 2-1-4 0-8 3-11 3 3 4 7 3 11 1-1 3-2 6-2-.5 4-4 7-9 7z"/>',
  cards: '<rect x="4" y="5" width="10" height="15" rx="1.500" transform="rotate(-8 9 12)"/><path d="M15.500 5.500l4.500 1.200-3 12.500-2.500-.6"/><path d="M9 9.500l1.200 2.400 2.600.3-1.900 1.800.5 2.600L9 15.300"/>',
  book: '<path d="M12 6c-2-2-5-2.500-9-2.500v15c4 0 7 .5 9 2.500 2-2 5-2.500 9-2.500v-15c-4 0-7 .5-9 2.500zM12 6v15"/>',
  lamp: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.5.400.8 1 .8 1.600h5.400c0-.6.3-1.200.8-1.600A6 6 0 0 0 12 3z"/>',
  menu: '<path d="M4 6.500h16M4 12h16M4 17.500h16"/>', search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
  web: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="19" cy="17" r="2"/><circle cx="12" cy="13" r="1.500"/><path d="M12 7v4.500M10.800 13.900L6.700 16M13.200 13.900l4.100 2.100M7 17h10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r="1"/><circle cx="4.500" cy="12" r="1"/><circle cx="4.500" cy="18" r="1"/>', chev: '<path d="M9 5l7 7-7 7"/>',
};
export const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

// The little moon in the top bar: lit part drawn for the real phase angle.
export function moonSVG(angle, size = 22) {
  const r = 10, k = Math.cos(angle * Math.PI / 180), wax = angle < 180, x = Math.abs(k) * r;
  const outer = wax ? 1 : 0, inner = (k > 0) === wax ? 0 : 1;
  return `<svg viewBox="-12 -12 24 24" width="${size}" height="${size}" aria-hidden="true"><circle r="${r}" fill="var(--moon-dark)" stroke="var(--line-2)" stroke-width=".8"/><path d="M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${x.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r}Z" fill="var(--moon-lit)"/></svg>`;
}
export const phaseName = a => { a = ((a % 360) + 360) % 360; const q = Math.round(a / 90) % 4, near = Math.abs(((a - q * 90 + 540) % 360) - 180) < 7; return near ? ['New Moon', 'First quarter', 'Full Moon', 'Last quarter'][q] : ['Waxing crescent', 'Waxing gibbous', 'Waning gibbous', 'Waning crescent'][Math.floor(a / 90)]; };

function sideHTML(current) {
  const open = current?.group || 'today';
  return GROUPS.map(g => {
    const on = g.id === open;
    return `<details class="sb-group" name="sb" data-hue="${g.hue}"${on ? ' open' : ''}><summary><span class="sb-ic">${icon(g.icon)}</span><span class="sb-lb">${esc(g.label)}</span><span class="sb-ch">${icon('chev', 14)}</span></summary><ul>${g.items.map(([key, href, title]) => {
      const here = current && (current.key === key || current.parent === key), kids = here ? childrenOf(key) : [];
      return `<li><a href="${R(href)}"${current?.key === key ? ' aria-current="page"' : here ? ' class="is-wing"' : ''}>${esc(title)}</a>${kids.length ? `<ul class="sb-kids">${kids.map(k => `<li><a href="${R(k.href)}"${current.key === k.key ? ' aria-current="page"' : ''}>${esc(k.title)}</a></li>`).join('')}</ul>` : ''}</li>`;
    }).join('')}</ul></details>`;
  }).join('');
}

const footHTML = () => `<div class="ft-in">
  <div class="ft-say"><b>The Astrologer’s Workbench</b><p>The planet positions are real astronomy, worked out on your device. What they are said to mean is belief, kept here as history and for reflection. Astrology has no demonstrated power to predict, and nothing here is medical, legal or money advice.</p></div>
  <nav aria-label="Main sections"><ul>${GROUPS.map(g => `<li><a href="${R(g.items[0][1] === 'index.html' ? 'index.html' : g.items[0][1])}">${esc(g.label)}</a></li>`).join('')}</ul></nav>
  <nav aria-label="About"><ul><li><a href="${R('pages/about/index.html')}">Sources and science</a></li><li><a href="${R('pages/gallery.html')}">Pictures and credits</a></li><li><a href="${R('pages/contents.html')}">Master index</a></li><li><a href="${R('pages/glossary.html')}">Glossary</a></li></ul></nav></div>`;

export function mountFrame() {
  const cur = itemForPath(location.pathname), group = cur ? groupById(cur.group) : null;
  const body = document.body, main = document.querySelector('main');
  body.classList.add('observatory-shell', 'atlas');
  if (group) body.dataset.hue = group.hue;
  if (main && !main.id) main.id = 'content';

  const skip = document.createElement('a');
  skip.className = 'skip-link'; skip.href = `#${main?.id || 'content'}`; skip.textContent = 'Skip to content';

  const top = document.createElement('header');
  top.className = 'site topbar';
  const parent = cur?.parent ? byKey(cur.parent) : null;
  top.innerHTML = `<div class="wrap">
    <button class="tb-btn tb-menu" type="button" aria-label="Open the menu" aria-expanded="false" aria-controls="site-nav">${icon('menu')}</button>
    <a class="brand" href="${R('index.html')}"><span class="mark" aria-hidden="true">✶</span><b><span class="tb-the">The Astrologer’s </span>Workbench</b></a>
    <nav class="tb-crumb" aria-label="You are here">${group && cur.key !== 'home' ? `<span>${esc(group.label)}</span>${parent ? `<a href="${R(parent.href)}">${esc(parent.title)}</a>` : ''}<span aria-current="page">${esc(cur.title)}</span>` : ''}</nav>
    <button class="tb-sky" type="button" aria-haspopup="dialog" aria-label="The sky now"><span class="tb-moon"></span><span class="tb-sky-t"></span></button>
    <button class="cmdk-btn tb-btn" type="button" aria-label="Search the site">${icon('search')}<span>Search</span></button>
    <nav class="main" hidden></nav></div>`;

  const side = document.createElement('aside');
  side.className = 'sidebar'; side.id = 'site-nav'; side.setAttribute('aria-label', 'All pages');
  side.innerHTML = `<div class="sb-head"><a class="brand" href="${R('index.html')}"><span class="mark" aria-hidden="true">✶</span><span><b>The Astrologer’s</b><b>Workbench</b></span></a><button class="tb-btn sb-close" type="button" aria-label="Close the menu">${icon('close')}</button></div><nav class="sb-nav" aria-label="Primary">${sideHTML(cur)}</nav>`;
  const veil = document.createElement('div'); veil.className = 'sb-veil';

  const dock = document.createElement('nav');
  dock.className = 'ob-mobile-nav dock'; dock.setAttribute('aria-label', 'Quick navigation');
  dock.innerHTML = [['index.html', 'Now', 'home', 'sun'], ['pages/calendar-wheel.html', 'Calendar', 'calendarwheel', 'calendar'], ['pages/sphere.html', 'Chart', 'sphere', 'wheel'], ['pages/connections.html', 'Web', 'connections', 'web']]
    .map(([h, l, k, i]) => `<a href="${R(h)}"${cur?.key === k ? ' aria-current="page"' : ''}>${icon(i)}<span>${l}</span></a>`).join('') + `<button type="button" class="dock-menu" aria-controls="site-nav" aria-expanded="false">${icon('menu')}<span>Menu</span></button>`;

  body.prepend(skip, side, veil, top);
  body.append(dock);

  // drawer on phones and narrow windows
  const setOpen = on => {
    body.classList.toggle('sb-open', on);
    top.querySelector('.tb-menu').setAttribute('aria-expanded', String(on)); dock.querySelector('.dock-menu').setAttribute('aria-expanded', String(on));
    if (on) side.querySelector('.sb-close').focus({ preventScroll: true });
  };
  top.querySelector('.tb-menu').onclick = dock.querySelector('.dock-menu').onclick = () => setOpen(!body.classList.contains('sb-open'));
  side.querySelector('.sb-close').onclick = veil.onclick = () => { setOpen(false); top.querySelector('.tb-menu').focus({ preventScroll: true }); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && body.classList.contains('sb-open')) setOpen(false); });
  const here = side.querySelector('[aria-current="page"]');
  if (here) requestAnimationFrame(() => { const n = side.querySelector('.sb-nav'); n.scrollTop = Math.max(0, here.offsetTop - n.clientHeight / 2); });

  if (main) { hangPlate(main, cur); foldLede(main); outline(main); }
  const foot = document.createElement('footer'); foot.className = 'site'; foot.innerHTML = footHTML();
  if (cur) body.append(connected(cur));
  body.append(foot);
  skyStrip(top.querySelector('.tb-sky'));
  return { top, side, foot, main, cur };
}

// ---- the page plate: the picture that belongs to this page, beside its title
function hangPlate(main, cur) {
  const plate = main.querySelector('.plate-head');
  if (!plate || plate.querySelector('.plate-art')) return;
  const a = artFor(cur);
  if (!a) return;
  const fig = document.createElement('figure'); fig.className = 'plate-art' + (a.w > a.h * 1.15 ? ' is-wide' : '');
  fig.innerHTML = `<a href="${R('pages/gallery.html')}#${a.id}"><img src="${R('assets/img/art/' + a.file)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" decoding="async"></a><figcaption>${esc(a.short)}</figcaption>`;
  plate.append(fig);
}
// Long introductions fold to three lines so the tool itself is on the first screen.
function foldLede(main) {
  const l = main.querySelector('.plate-head .lede'); if (!l) return;
  requestAnimationFrame(() => {
    if (l.scrollHeight < 150) return;
    l.classList.add('is-folded'); const b = document.createElement('button'); b.type = 'button'; b.className = 'lede-more'; b.textContent = 'Read more'; b.setAttribute('aria-expanded', 'false');
    b.onclick = () => { const on = l.classList.toggle('is-folded'); b.textContent = on ? 'Read more' : 'Show less'; b.setAttribute('aria-expanded', String(!on)); };
    l.after(b);
  });
}
// ---- "On this page": a list of the sections, for pages long enough to need it
function outline(main) {
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ol-btn'; btn.innerHTML = `${icon('list', 18)}<span>On this page</span>`; btn.setAttribute('aria-expanded', 'false'); btn.hidden = true;
  const box = document.createElement('div'); box.className = 'ol-box'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'On this page');
  document.body.append(box, btn);
  const heads = () => [...main.querySelectorAll('h2')].filter(h => h.offsetParent !== null && !h.closest('dialog,[hidden],details:not([open])') && h.textContent.trim());
  const check = () => { btn.hidden = heads().length < 4 || document.documentElement.scrollHeight < innerHeight * 3; };
  check(); setTimeout(check, 1200); setTimeout(check, 4000);
  const close = () => { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.onclick = () => {
    if (!box.hidden) return close();
    const hs = heads(), y = scrollY + 140; let at = 0; hs.forEach((h, i) => { if (h.getBoundingClientRect().top + scrollY < y) at = i; });
    box.innerHTML = `<b>On this page</b><ol>${hs.map((h, i) => `<li><button type="button" data-i="${i}"${i === at ? ' aria-current="true"' : ''}>${esc(h.textContent.trim().replace(/\s+/g, ' ').slice(0, 80))}</button></li>`).join('')}</ol>`;
    box.querySelectorAll('button').forEach(b => b.onclick = () => { close(); const t = hs[+b.dataset.i]; scrollTo({ top: t.getBoundingClientRect().top + scrollY - 84, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); t.tabIndex = -1; t.focus({ preventScroll: true }); });
    box.hidden = false; btn.setAttribute('aria-expanded', 'true'); box.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  };
  document.addEventListener('click', e => { if (!box.hidden && !e.target.closest('.ol-box,.ol-btn')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { close(); btn.focus(); } });
}
// ---- "Connected": where this page's planets, signs and topics turn up elsewhere
function connected(cur) {
  const s = document.createElement('section'); s.className = 'next-up connected'; s.setAttribute('aria-label', 'Connected pages');
  const wing = cur.parent ? [byKey(cur.parent), ...childrenOf(cur.parent)] : childrenOf(cur.key);
  const rel = related(cur.parent ? byKey(cur.parent) : cur, wing.length ? 4 : 6);
  const i = wing.indexOf(cur), next = wing.length ? (i >= 0 ? wing[i + 1] : wing[0]) : null;
  if (!next && !rel.length) { s.hidden = true; return s; }
  s.innerHTML = `<h2>Connected</h2><ul>${next ? `<li class="is-next" data-hue="${groupById(next.group).hue}"><a href="${R(next.href)}"><small>Next in this part</small><b>${esc(next.title)}</b><span>${esc(next.line)}</span></a></li>` : ''}${rel.map(r => `<li data-hue="${groupById(r.group).hue}"><a href="${R(r.href)}"><small>${esc(groupById(r.group).label)}</small><b>${esc(r.title)}</b><span>${esc(r.line)}</span></a></li>`).join('')}</ul>`;
  return s;
}
// ---- the live sky in the top bar
function skyStrip(btn) {
  const go = async () => {
    try {
      const sky = await import('./sky-now.js');
      const draw = () => { const n = sky.skyNow(); btn.querySelector('.tb-moon').innerHTML = moonSVG(n.moon.phase); btn.querySelector('.tb-sky-t').innerHTML = `<b>${esc(n.moon.sign)}</b> Moon${n.hour ? ` · hour of <b>${esc(n.hour.ruler)}</b>` : ''}`; btn.classList.add('is-on'); };
      draw(); setInterval(() => { if (!document.hidden) draw(); }, 60000);
      btn.onclick = () => sky.openSky(draw);
    } catch { btn.hidden = true; }
  };
  (window.requestIdleCallback || (f => setTimeout(f, 400)))(go, { timeout: 1500 });
}
export { ITEMS, GROUPS, artById };
