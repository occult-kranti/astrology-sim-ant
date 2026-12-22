// chrome.js — the frame round every page: the side bar of eight rooms, the top
// bar, the phone dock, the cover with its engraving, the folded small print,
// the page outline and the "Connected" panel. shared.js calls mountFrame().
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
  person: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/>',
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
  fold: '<path d="M4 5h16v14H4zM9.500 5v14M16.500 9.500L14 12l2.500 2.500"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r="1"/><circle cx="4.500" cy="12" r="1"/><circle cx="4.500" cy="18" r="1"/>', chev: '<path d="M9 5l7 7-7 7"/>',
};
export const icon = (n, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

// The little moon in the top bar: lit part drawn for the real phase angle.
export function moonSVG(angle, size = 22) {
  const r = 10, k = Math.cos(angle * Math.PI / 180), wax = angle < 180, x = Math.abs(k) * r;
  const outer = wax ? 1 : 0, inner = (k > 0) === wax ? 0 : 1;
  return `<svg viewBox="-12 -12 24 24" width="${size}" height="${size}" aria-hidden="true"><circle r="${r}" fill="var(--moon-dark)" stroke="var(--ui-ink)" stroke-width="1"/><path d="M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${x.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r}Z" fill="var(--moon-lit)"/></svg>`;
}
export const phaseName = a => { a = ((a % 360) + 360) % 360; const q = Math.round(a / 90) % 4, near = Math.abs(((a - q * 90 + 540) % 360) - 180) < 7; return near ? ['New Moon', 'First quarter', 'Full Moon', 'Last quarter'][q] : ['Waxing crescent', 'Waxing gibbous', 'Waning gibbous', 'Waning crescent'][Math.floor(a / 90)]; };

function sideHTML(current) {
  const open = current?.group || 'today';
  return GROUPS.map(g => `<details class="sb-group" name="sb" data-hue="${g.hue}"${g.id === open ? ' open' : ''}><summary title="${esc(g.label)}"><span class="sb-ic">${icon(g.icon, 20)}</span><span class="sb-lb">${esc(g.label)}</span><span class="sb-ch">${icon('chev', 14)}</span></summary><div class="sb-in">${g.shelves.map(sh => `${sh.name ? `<span>${esc(sh.name)}</span>` : ''}<ul>${sh.items.map(([key, href, title]) => {
      const here = current && (current.key === key || current.parent === key), kids = here ? childrenOf(key) : [];
      return `<li><a href="${R(href)}"${current?.key === key ? ' aria-current="page"' : here ? ' class="is-wing"' : ''}>${esc(title)}</a>${kids.length ? `<ul class="sb-kids">${kids.map(k => `<li><a href="${R(k.href)}"${current.key === k.key ? ' aria-current="page"' : ''}>${esc(k.title)}</a></li>`).join('')}</ul>` : ''}</li>`;
    }).join('')}</ul>`).join('')}</div></details>`).join('');
}

const footHTML = () => `<div class="ft-in">
  <div class="ft-say"><p>Where the planets are is astronomy, worked out on your device. What they are said to mean is old belief, kept here as history and for reflection. It has never been shown to predict anything, so don’t use it for medical, legal or money decisions.</p></div>
  <nav aria-label="About"><ul><li><a href="${R('pages/about/index.html')}">Sources and science</a></li><li><a href="${R('pages/gallery.html')}">Picture credits</a></li><li><a href="${R('pages/glossary.html')}">Glossary</a></li><li><a href="${R('pages/contents.html')}">Every page, by topic</a></li></ul></nav></div>`;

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
    <a class="brand" href="${R('index.html')}"><span class="mark" aria-hidden="true"></span><b><span class="tb-the">The Astrologer’s </span>Workbench</b></a>
    <nav class="tb-crumb" aria-label="You are here">${group && cur.key !== 'home' ? `<span>${esc(group.label)}</span>${parent ? `<a href="${R(parent.href)}">${esc(parent.title)}</a>` : ''}<span aria-current="page">${esc(cur.title)}</span>` : ''}</nav>
    <button class="cmdk-btn tb-btn" type="button" aria-label="Search the site, or ask for a date">${icon('search', 20)}<span>Search, or “next full moon”</span></button>
    <button class="tb-sky" type="button" aria-haspopup="dialog" aria-label="The sky now"><span class="tb-moon"></span><span class="tb-sky-t"></span></button>
    <nav class="main" hidden></nav><button class="tb-btn tb-me" type="button" aria-haspopup="dialog" aria-label="Your birthday and place">${icon('person')}</button></div>`;

  const side = document.createElement('aside');
  side.className = 'sidebar'; side.id = 'site-nav'; side.setAttribute('aria-label', 'All pages');
  side.innerHTML = `<div class="sb-head"><a class="brand" href="${R('index.html')}"><span class="mark" aria-hidden="true"></span><span><b>The Astrologer’s</b><b>Workbench</b></span></a><button class="tb-btn sb-fold" type="button" aria-pressed="false" aria-label="Fold the menu to icons" title="Fold the menu">${icon('fold', 18)}</button><button class="tb-btn sb-close" type="button" aria-label="Close the menu">${icon('close')}</button></div><nav class="sb-nav" aria-label="Primary">${sideHTML(cur)}</nav>`;
  const veil = document.createElement('div'); veil.className = 'sb-veil';

  const dock = document.createElement('nav');
  dock.className = 'ob-mobile-nav dock'; dock.setAttribute('aria-label', 'Quick navigation');
  dock.innerHTML = [['index.html', 'Today', 'today'], ['pages/my-chart.html', 'You', 'you'], ['pages/tarot.html', 'Ask', 'ask'], ['pages/calendar-wheel.html', 'Calendar', 'calendars']]
    .map(([h, l, g]) => `<a href="${R(h)}" data-hue="${g}"${cur?.group === g ? ' aria-current="page"' : ''}><i>${icon(groupById(g).icon)}</i><span>${l}</span></a>`).join('') + `<button type="button" class="dock-menu" aria-controls="site-nav" aria-expanded="false"${cur && !['today', 'you', 'ask', 'calendars'].includes(cur.group) ? ` data-hue="${cur.group}" aria-current="true"` : ''}><i>${icon('menu')}</i><span>All</span></button>`;

  body.prepend(skip, side, veil, top);
  body.append(dock);

  // on a laptop the menu can fold to a strip of icons, to give a tool the room
  const slim = (on, keep = true) => { body.classList.toggle('sb-slim', on); const b = side.querySelector('.sb-fold'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Open the menu out' : 'Fold the menu to icons'); if (keep) store.set('wb:side', on ? 'slim' : 'full'); };
  slim(store.get('wb:side') === 'slim', false); side.querySelector('.sb-fold').onclick = () => slim(!body.classList.contains('sb-slim'));
  side.querySelector('.sb-nav').addEventListener('click', e => { const d = e.target.closest('summary')?.parentElement; if (d && body.classList.contains('sb-slim') && innerWidth >= 1100) { e.preventDefault(); slim(false); side.querySelectorAll('.sb-group').forEach(x => { x.open = x === d; }); } });
  // drawer on phones and narrow windows
  let opener = null; // closing gives the keyboard back to the button that opened it
  const setOpen = on => {
    body.classList.toggle('sb-open', on);
    top.querySelector('.tb-menu').setAttribute('aria-expanded', String(on)); dock.querySelector('.dock-menu').setAttribute('aria-expanded', String(on));
    if (on) side.querySelector('.sb-close').focus({ preventScroll: true });
  };
  const shutMenu = () => { setOpen(false); (opener || top.querySelector('.tb-menu')).focus({ preventScroll: true }); };
  top.querySelector('.tb-menu').onclick = dock.querySelector('.dock-menu').onclick = e => { opener = e.currentTarget; setOpen(!body.classList.contains('sb-open')); };
  side.querySelector('.sb-close').onclick = veil.onclick = shutMenu;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && body.classList.contains('sb-open')) shutMenu(); });
  const here = side.querySelector('[aria-current="page"]');
  if (here) requestAnimationFrame(() => { const n = side.querySelector('.sb-nav'); n.scrollTop = Math.max(0, here.offsetTop - n.clientHeight / 2); });

  // a box the browser won't accept may sit in a closed fold: open it, or the button seems dead
  document.addEventListener('invalid', e => { for (let d = e.target.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; }, true);

  const wide = () => document.documentElement.style.setProperty('--mw', `${body.clientWidth - parseFloat(getComputedStyle(body).paddingLeft)}px`);
  wide(); new ResizeObserver(wide).observe(document.documentElement);
  if (main) { cover(main, cur); outline(main); plainTimes(main); hideEmpty(main); }
  const foot = document.createElement('footer'); foot.className = 'site'; foot.innerHTML = tailpiece() + footHTML();
  if (cur) body.append(connected(cur));
  body.append(foot);
  skyStrip(top.querySelector('.tb-sky'));
  top.querySelector('.tb-me').onclick = async () => (await import('./me.js')).openMe();
  return { top, side, foot, main, cur };
}

// ---- the cover: a title page, with the page's own engraving printed beside it. Whatever else stood in the old
// heading goes into a fold just below, so the tool is on the first screen.
function cover(main, cur) {
  if (!cur || cur.key === 'home' || main.querySelector('.cover')) return;
  const plate = main.querySelector('.plate-head'), h1 = (plate || main).querySelector('h1'); if (!h1) return;
  const a = artFor(cur), c = document.createElement('div'), g = groupById(cur.group), up = cur.parent && byKey(cur.parent);
  c.className = 'cover bleed' + (a ? '' : ' no-art'); if (h1.textContent.trim().length > 21) h1.classList.add('is-long'); if (/\S{13}/.test(h1.textContent)) h1.classList.add('is-word');
  c.innerHTML = `<div class="cv-t"><p class="cv-r">${up ? `<a href="${R(up.href)}">${esc(up.title)}</a>` : esc(g?.label || '')}</p><p class="cv-l">${esc(cur.line)}.</p></div>${a ? `<a class="cv-w" href="${R('pages/gallery.html')}#${a.id}" title="${esc(a.short)}"><img src="${R(`assets/img/ink/${a.id}.webp`)}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" decoding="async"></a>` : ''}`;
  c.querySelector('.cv-r').after(h1); main.prepend(c);
  const row = document.createElement('div'); row.className = 'fold-row';
  if (plate) {
    const rest = plate.querySelector('.ph-text') || plate; rest.querySelectorAll('.crumb,.ac-crumb,[class$="-kicker"],[class$="-eyebrow"],[class$="-overline"],.eyebrow').forEach(x => x.remove());
    if (rest.textContent.trim()) { const d = document.createElement('details'); d.className = 'about-page'; d.innerHTML = '<summary>About this page</summary><div></div>'; d.lastChild.append(...rest.childNodes); row.append(d); }
    plate.replaceWith(row);
  } else c.after(row);
  // On a page with a tool, the reading matter in front of it goes in the fold too.
  if (main.querySelector('form,.calc,textarea,input:not([type="search"])')) {
    let n = row.nextSibling; const move = [];
    while (n) { const nx = n.nextSibling; if (n.nodeType === 1) { if (n.matches('details.callout.science,details.ep-note') || (n.matches('details') && /^\s*honest/i.test(n.querySelector('summary')?.textContent || ''))) { row.append(n); n = nx; continue; } if (!n.matches('p,ul,.callout,.ep-strip,blockquote,style') || n.querySelector('button,input,select') || (n.querySelector('.btn') && n.textContent.trim().length < 80) || (n.id && n.matches('div'))) break; } else if (n.nodeType === 3 && n.textContent.trim()) break; move.push(n); n = nx; }
    const real = move.filter(x => x.nodeType === 1 && x.tagName !== 'STYLE' && x.textContent.trim()); if (real.length) { let d = row.querySelector('.about-page'); if (!d) { d = document.createElement('details'); d.className = 'about-page'; d.innerHTML = '<summary>About this page</summary><div></div>'; row.prepend(d); } d.lastChild.append(...real); }
  }
  const note = row.nextElementSibling; if (note?.matches?.('details.callout.science')) row.append(note);
  row.querySelectorAll(':scope > details:not(.about-page) > summary').forEach(x => { x.textContent = 'What’s fact, what’s belief'; x.parentElement.className = 'callout science'; });
  if (row.children.length) { c.querySelector('.cv-t').append(row); document.addEventListener('click', e => { if (innerWidth >= 1100 && !e.target.closest('.fold-row')) row.querySelectorAll('details[open]').forEach(d => { d.open = false; }); }); row.querySelectorAll('details').forEach(d => d.setAttribute('name', 'cover-notes')); } else row.remove();
  desk(main, c);
}
// ---- the desk: on a laptop a tool's form stands in a column at the left and stays
// put, and what it works out runs down the right. On a phone it's one column.
// Pages whose answers are wide tables keep the form on top.
const WIDE = /\/(book\d\/master|trajectory|moments|workbench|vedic\/delineation|prasna|thelemic-times)\.html$/;
function desk(main, c) {
  if (main.querySelector('.work') || WIDE.test(location.pathname)) return;
  const f = [...main.children].find(x => x.matches('form.calc, div.calc, section.calc') && x.querySelector('input,select') && x.querySelector('button')); if (!f || f.previousElementSibling !== c) return;
  const rest = []; for (let n = f.nextSibling; n; n = n.nextSibling) rest.push(n); if (!rest.some(x => x.nodeType === 1 && x.matches('section,div,h2'))) return;
  const w = document.createElement('div'), l = document.createElement('div'), r = document.createElement('div'); w.className = 'work'; l.className = 'work-l'; r.className = 'work-r'; f.before(w); l.append(f); r.append(...rest); w.append(l, r); const fit = () => l.classList.toggle('is-tall', f.offsetHeight > innerHeight - 90); new ResizeObserver(fit).observe(f); fit();
}
// ---- "On this page": a list of the sections, for pages long enough to need it
function outline(main) {
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ol-btn'; btn.innerHTML = `${icon('list', 18)}<span>On this page</span>`; btn.setAttribute('aria-expanded', 'false'); btn.hidden = true;
  const box = document.createElement('div'); box.className = 'ol-box'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'On this page');
  document.body.append(box, btn);
  const heads = () => [...main.querySelectorAll('h2')].filter(h => h.offsetParent !== null && !h.closest('dialog,[hidden],details:not([open])') && h.textContent.trim());
  // a class, not body:has(): that made the browser restyle the whole page after every small change
  const check = () => { btn.hidden = heads().length < 4 || document.documentElement.scrollHeight < innerHeight * 3; document.body.classList.toggle('has-ol', !btn.hidden); };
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
  const li = r => `<li data-hue="${r.group}"><a href="${R(r.href)}"><i>${icon(groupById(r.group).icon, 22)}</i><b>${esc(r.title)}</b><span>${esc(r.line)}</span></a></li>`;
  s.innerHTML = `<h2>Goes with this</h2><ul>${next ? li(next) : ''}${rel.map(li).join('')}</ul>`;
  return s;
}
// ---- the live sky in the top bar
function skyStrip(btn) {
  const go = async () => {
    try {
      const sky = await import('./sky-now.js');
      const draw = () => { const n = sky.skyNow(); btn.querySelector('.tb-moon').innerHTML = moonSVG(n.moon.phase); btn.querySelector('.tb-sky-t').innerHTML = `<b>${esc(n.moon.sign)}</b> Moon${n.hour ? ` · hour of <b>${esc(n.hour.ruler)}</b>` : ''}`; btn.classList.add('is-on'); };
      draw(); setInterval(() => { if (!document.hidden) draw(); }, 60000); document.addEventListener('wb:place', draw); sky.guessPlace().catch(() => { /* no guess is fine */ });
      btn.onclick = () => sky.openSky(draw);
    } catch { btn.hidden = true; }
  };
  (window.requestIdleCallback || (f => setTimeout(f, 400)))(go, { timeout: 1500 });
}
// ---- machine times (2026-12-22T06:04:00.491Z) read as dates; data boxes keep them exact,
// and the box around a plain date keeps the exact time in data-exact-time and its tooltip
const ISO = /\b(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)?/g, MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
function plainTimes(main) {
  const seen = new WeakMap();
  const keep = p => {
    const all = [...p.childNodes].flatMap(n => seen.get(n)?.exact || []).join(' '), old = p.dataset.exactTime; if (all === (old || '')) return;
    const own = p instanceof HTMLElement && (!p.title || p.title === 'Exact time: ' + old);
    if (all) { p.dataset.exactTime = all; if (own) p.title = 'Exact time: ' + all; } else { delete p.dataset.exactTime; if (own) p.removeAttribute('title'); }
  };
  const one = t => {
    const p = t.parentElement; if (seen.get(t)?.text === t.data) return; seen.delete(t);
    if (t.data.includes('T') && ISO.test(t.data) && !p?.closest('pre,code,textarea,script,style,metadata,svg title,svg desc,[contenteditable],[data-exact]')) {
      const exact = []; t.data = t.data.replace(ISO, (m, y, mo, d, h, i, z) => { exact.push(m); return `${+d} ${MON[mo - 1]} ${y}, ${h}:${i}${z === 'Z' ? ' UTC' : z ? ` (${z} from UTC)` : ''}`; }); seen.set(t, { text: t.data, exact });
    }
    ISO.lastIndex = 0; if (p && (seen.has(t) || p.dataset.exactTime)) keep(p);
  };
  const walk = n => { if (n.nodeType === 3) return one(n); if (n.nodeType !== 1) return; const w = document.createTreeWalker(n, 4); while (w.nextNode()) one(w.currentNode); };
  walk(main); new MutationObserver(l => { for (const r of l) if (r.type === 'characterData') one(r.target); else { r.addedNodes.forEach(walk); if (r.target.dataset?.exactTime) keep(r.target); } }).observe(main, { childList: true, subtree: true, characterData: true });
}
// ---- a result box with only its heading in it stays away until the tool fills it
function hideEmpty(main) {
  if (!main.querySelector('form,button,input')) return; let due = 0;
  const bare = s => { if (s.querySelector('svg,canvas,img,input,select,textarea,button,iframe,a,summary,li,td')) return false; const h = s.querySelector('h2,h3'); return !!h && /^(Enter a birth (moment|date)[^.]*\.)?$/.test(s.textContent.trim().slice(h.textContent.trim().length).trim()); };
  const run = () => main.querySelectorAll('section').forEach(s => { const b = bare(s); if (b !== s.classList.contains('is-bare')) s.classList.toggle('is-bare', b); });
  run(); new MutationObserver(() => { clearTimeout(due); due = setTimeout(run, 60); }).observe(main, { childList: true, subtree: true });
}
export { ITEMS, GROUPS, artById, plainTimes };
// tailpiece: the small device a printer set at the end of a chapter. A swelled
// rule, a graduated scale, and the Moon's month either side of the Sun.
function tailpiece() {
  const n = v => v.toFixed(1), moon = (x, f) => { const r = 4.6, w = r * (1 - 2 * Math.abs(f)), lit = f < 0 ? 0 : 1; // f: -1..1, how far from new
    return `<circle cx="${x}" cy="20" r="${r}" fill="none" stroke="currentColor" stroke-width=".7"/><path d="M${x} ${20 - r}A${r} ${r} 0 0 ${lit ? 0 : 1} ${x} ${20 + r}A${n(Math.abs(w))} ${r} 0 0 ${(w > 0) === !!lit ? 1 : 0} ${x} ${20 - r}" fill="currentColor"/>`; };
  let rays = '', scale = '', moons = '';
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, o = i % 2 ? 11 : 15, p = (r, t) => `${n(160 + r * Math.cos(a + t))} ${n(20 + r * Math.sin(a + t))}`; rays += i % 2 ? `M${p(7.6, 0)}L${p(o, 0)}` : `M${p(7.4, -.13)}L${p(o, 0)}L${p(7.4, .13)}`; }
  for (let x = 26; x <= 130; x += 4) { const h = (x - 26) % 20 ? 2 : 4; scale += `M${x} 28v${h}M${320 - x} 28v${h}`; }
  [.12, .3, .5, .72, .92].forEach((f, i) => { moons += moon(42 + i * 19, f) + moon(278 - i * 19, -f); });
  return `<svg class="tailpiece" viewBox="0 0 320 40" aria-hidden="true"><path d="M8 11C60 9.4 100 9.4 138 11C100 12.2 60 12.2 8 11ZM312 11C260 9.4 220 9.4 182 11C220 12.2 260 12.2 312 11Z" fill="currentColor"/><path d="M20 28H138M182 28H300${scale}" fill="none" stroke="currentColor" stroke-width=".6"/>${moons}<path d="${rays}" fill="none" stroke="currentColor" stroke-width=".7"/><circle cx="160" cy="20" r="6.6" fill="none" stroke="currentColor" stroke-width=".9"/><path d="M157.4 18.6h1.6M161 18.6h1.6M160 18.6v2.6M157.6 22.6q2.4 1.7 4.8 0" fill="none" stroke="currentColor" stroke-width=".7"/><path d="M4 11l3-2 3 2-3 2zM310 11l3-2 3 2-3 2z" fill="currentColor"/></svg>`;
}
