// kit.js — the frame the small sites share: top bar, phone dock, the menu with
// the three looks, the foot. No calculation happens here.
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { esc };
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const WORKBENCH = 'https://astrology.occultkranti.com/';
export const FAMILY = [
  { id: 'tarot', name: 'Tarot', url: 'https://tarot.occultkranti.com/', line: 'Lay a spread and read the cards' },
  { id: 'chinese', name: 'Chinese Calendar', url: 'https://chinesecalendar.occultkranti.com/', line: 'Today’s lunar date, solar terms and festivals' },
  { id: 'indian', name: 'Indian Calendar', url: 'https://indiancalendar.occultkranti.com/', line: 'Today’s Panchang for your town' },
  { id: 'workbench', name: 'The Astrologer’s Workbench', url: WORKBENCH, line: 'Every chart, calendar, oracle and old book' },
];
const P = {
  cards: '<rect x="4" y="6" width="10" height="14" rx="1.2" transform="rotate(-8 9 13)"/><rect x="10.5" y="4.5" width="10" height="14" rx="1.2" transform="rotate(8 15.5 11.5)"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx=".8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx=".8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx=".8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx=".8"/>',
  book: '<path d="M4 5.5c2.7-1 5.3-1 8 .5 2.7-1.5 5.3-1.5 8-.5v13c-2.7-1-5.3-1-8 .5-2.7-1.5-5.3-1.5-8-.5zM12 6v13"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="1.2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  swap: '<path d="M5 8.5h13l-3.5-3.5M19 15.5H6l3.5 3.5"/>',
  ring: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.3"/>',
  moon: '<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/>',
  more: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  pin: '<path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
};
export const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;

// ---- the three looks: the Workbench's own key and values, so one choice reads the same on each site
const LOOKS = [['parchment', 'Paper', '#efe3c8'], ['midnight', 'Night', '#1b191c'], ['mineral', 'Blue paper', '#b2c0c4']];
const KEY = 'wb:appearance:v1';
// The phone browser's own bar takes the look's paper color.
function tintBrowser(theme) { const meta = $('meta[name="theme-color"]'), look = LOOKS.find(l => l[0] === theme); if (meta && look) meta.content = look[2]; }
function setLook(theme) {
  document.documentElement.dataset.uiTheme = theme; tintBrowser(theme);
  try { localStorage.setItem(KEY, JSON.stringify({ theme })); } catch { /* private mode: the look holds for this page */ }
  $$('.looks button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === theme)));
}

let toastTimer = 0;
export function toast(text) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
export async function copyText(text, done = 'Copied.') {
  try { await navigator.clipboard.writeText(text); toast(done); return true; }
  catch { toast('Couldn’t copy. The link is in the address bar.'); return false; }
}
export function download(text, name, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Calls back with 1 for a swipe to the left (go on) and -1 for a swipe to the right (go back).
 *  Scrolling up and down is left alone, and so are the screen's edges, where the phone's own back gesture lives. */
export function onSwipe(el, fn) {
  if (!el) return;
  let x0 = 0, y0 = 0, t0 = 0, live = false;
  el.addEventListener('touchstart', e => { const t = e.touches[0]; live = e.touches.length === 1 && t.clientX > 24 && t.clientX < window.innerWidth - 24; x0 = t.clientX; y0 = t.clientY; t0 = e.timeStamp; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (!live) return; live = false;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (e.timeStamp - t0 < 800 && Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) fn(dx < 0 ? 1 : -1);
  }, { passive: true });
}

// On a phone each table row is shown as a short block (kit.css), so every cell after the first needs its column's
// name beside it. The name comes from the column's heading, or from data-l on that heading when a shorter one reads better.
// The roles keep the table a table for a screen reader once its rows are no longer laid out as one.
function labelTables(root) {
  for (const table of $$('table.tbl', root)) {
    const heads = $$('thead th', table), names = heads.map(th => th.dataset.l != null ? th.dataset.l : th.textContent.trim());
    if (!table.hasAttribute('role')) { table.setAttribute('role', 'table'); $$('thead, tbody', table).forEach(g => g.setAttribute('role', 'rowgroup')); $$('thead tr', table).forEach(r => r.setAttribute('role', 'row')); heads.forEach(th => th.setAttribute('role', 'columnheader')); }
    for (const row of $$('tbody tr', table)) {
      if (row.hasAttribute('role')) continue;
      row.setAttribute('role', 'row');
      [...row.children].forEach((cell, i) => { cell.setAttribute('role', cell.tagName === 'TH' ? 'rowheader' : 'cell'); if (i && names[i]) cell.dataset.l = names[i]; });
    }
  }
}

/** mountSite({ id, name, nav: [{ href, label, icon, line }], current, note }) */
export function mountSite({ id, name, nav, current, note }) {
  const here = nav.find(n => n.href === current) || nav[0];
  const links = withIcons => nav.map(n => `<a href="${n.href}"${n === here ? ' aria-current="page"' : ''}>${withIcons ? icon(n.icon) : ''}<span>${esc(n.label)}</span></a>`).join('');
  const bar = document.createElement('header');
  // The class and id names "site", "skip-link" and "site-nav" are the ones this repository's every-page check looks for.
  bar.className = 'kb site';
  bar.innerHTML = `<a class="skip skip-link" href="#content">Skip to content</a><div class="kb-in">
    <a class="brand" href="index.html"><i class="mark"></i><b>${esc(name)}</b></a>
    <div id="site-nav"><nav class="kb-nav" aria-label="Primary">${links(false)}</nav></div><i class="kb-sep"></i>
    <a class="kb-link" href="https://occultkranti.com/contact">Contact</a>
    <button type="button" class="kb-btn" id="kit-menu" aria-haspopup="dialog" aria-label="Menu: looks, sister sites and contact">${icon('more')}</button></div>`;
  document.body.prepend(bar);

  const dock = document.createElement('nav');
  dock.className = 'kd'; dock.setAttribute('aria-label', 'Pages');
  dock.innerHTML = links(true);
  document.body.append(dock);

  const foot = document.createElement('footer');
  foot.className = 'kf';
  foot.innerHTML = `<div class="kf-in"><p>${note}</p><nav aria-label="About">
    <a href="${WORKBENCH}">The Astrologer’s Workbench</a>${FAMILY.filter(f => f.id !== id && f.id !== 'workbench').map(f => `<a href="${f.url}">${esc(f.name)}</a>`).join('')}
    <a href="https://occultkranti.com/">Occult Kranti</a><a href="https://occultkranti.com/contact">Contact</a></nav></div>`;
  document.body.append(foot);

  const menu = document.createElement('dialog');
  menu.className = 'menu'; menu.setAttribute('aria-label', 'Menu');
  const now = document.documentElement.dataset.uiTheme || 'parchment';
  menu.innerHTML = `<div class="menu-in"><div class="menu-top"><b>${esc(name)}</b><button type="button" class="kb-btn" data-close aria-label="Close the menu">${icon('x')}</button></div>
    <h2>The look</h2><div class="looks">${LOOKS.map(([k, label, c]) => `<button type="button" data-look="${k}" aria-pressed="${k === now}"><i style="background:${c}"></i>${label}</button>`).join('')}</div>
    <h2>On this site</h2><ul>${nav.map(n => `<li><a href="${n.href}"${n === here ? ' aria-current="page"' : ''}><b>${esc(n.label)}</b>${n.line ? `<span>${esc(n.line)}</span>` : ''}</a></li>`).join('')}</ul>
    <h2>The family</h2><ul>${FAMILY.map(f => `<li><a href="${f.id === id ? 'index.html' : f.url}"${f.id === id ? ' aria-current="true"' : ''}><b>${esc(f.name)}</b><span>${esc(f.line)}</span></a></li>`).join('')}</ul>
    <h2>Say hello</h2><ul><li><a href="https://occultkranti.com/contact"><b>Contact</b><span>Write to Occult Kranti</span></a></li><li><a href="https://occultkranti.com/"><b>Occult Kranti</b><span>Every project in one place</span></a></li></ul></div>`;
  document.body.append(menu);
  $('#kit-menu').addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', e => {
    if (e.target === menu || e.target.closest('[data-close]')) menu.close();
    const look = e.target.closest('[data-look]'); if (look) setLook(look.dataset.look);
  });
  const main = $('main'); if (main && !main.id) main.id = 'content';
  tintBrowser(now);
  if (main) { labelTables(main); new MutationObserver(() => labelTables(main)).observe(main, { childList: true, subtree: true }); }
}

// ---- small date helpers both calendars use: a civil day is { y, m, d }
export const pad = n => String(n).padStart(2, '0');
export const iso = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;
export const fromISO = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
export const dayNumber = ({ y, m, d }) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
export const fromDayNumber = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
export const addDays = (day, n) => fromDayNumber(dayNumber(day) + n);
export const weekday = day => new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = day => `${WEEKDAYS[weekday(day)]}, ${day.d} ${MONTHS[day.m - 1]} ${day.y}`;
export const shortDate = day => `${day.d} ${MONTHS[day.m - 1].slice(0, 3)} ${day.y}`;
/** The civil day it is now in a time zone (the reader's own when none is given). */
export function todayIn(timeZone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day };
}
/** The six-week grid that shows a month: 42 civil days starting on a Sunday. */
export function monthGrid(y, m) {
  const first = { y, m, d: 1 }, start = dayNumber(first) - weekday(first);
  return Array.from({ length: 42 }, (_, i) => fromDayNumber(start + i));
}
export const ordinal = n => { const v = n % 100, s = ['th', 'st', 'nd', 'rd']; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
