// ============================================================================
//  shared.js — injects the site header/nav and footer on every page, and
//  provides small UI helpers (city presets, geolocation, datetime). Computes
//  the site root from its own URL so links work at any depth and under the
//  GitHub Pages project subpath (…github.io/astrology-sim-ant/).
// ============================================================================

// site root, e.g. ".../astrology-sim-ant"
export const ROOT = new URL('../../../', import.meta.url).href.replace(/\/$/, '');
const R = p => `${ROOT}/${p.replace(/^\//, '')}`;

import { autolinkGlossary, autolinkResults } from './autolink.js';
import { attachGeolocate, nearestCity } from './location.js';
import { injectIcons } from './art/icons.js';
import { adoptArt } from './art/adopt.js';
import { initAppearance } from './appearance.js';
import { mountFrame } from './chrome.js';
import { GROUPS, ITEMS, itemForPath } from '../core/data/atlas-map.js';

// Every page, its group and its links live in one file: core/data/atlas-map.js.
// NAV_GROUPS keeps the shape the search palette and tests read: [href, label, key].
export const NAV_GROUPS = GROUPS.map(g => ({ label: g.label, key: g.id, items: ITEMS.filter(i => i.group === g.id).map(i => [i.href, i.title, i.parent || i.key]) }));

export function currentSection() {
  const item = itemForPath(location.pathname);
  return item ? item.parent || item.key : '';
}

export function mountChrome(activeKey = '') {
  const active = currentSection() || activeKey;
  const { top: header, main: mainEl } = mountFrame();
  initAppearance({ mount: header.querySelector('.wrap') });
  if (mainEl) import('./dim.js').then(m => m.watchCharts(mainEl)).catch(() => { /* the flat wheel remains */ });
  if (mainEl) import('./view-tools.js').then(m => m.watchViews(mainEl)).catch(e => console.warn('view tools:', e.message));
  if (mainEl) import('./easy-place.js').then(m => (m.openInvalid(mainEl), document.readyState === 'complete' ? m.watchPlaces(mainEl) : addEventListener('load', () => m.watchPlaces(mainEl)))).catch(() => { /* the plain boxes remain */ });
  // Per-tool assistance is discovery-only until the visitor prepares a prompt.
  // It never scrapes chart results, persisted births or provider configuration.
  // Use the registry's actual route mapping, including nested Pages paths.
  if (mainEl && !document.getElementById('tool-assistant')) {
    import('../core/tool-guide.js').then(async guide => {
      const pagePath = window.location.pathname;
      if (!guide.toolGuideForPage(pagePath).length) return;
      const host = document.createElement('section');
      host.id = 'tool-assistant';
      host.style.scrollMarginBlockStart = 'var(--tool-guide-scroll-margin, 7rem)';
      host.style.gridColumn = '1 / -1';
      host.setAttribute('aria-label', 'Tool guide, chatbot handoff and MCP availability');
      mainEl.append(host);
      // Native focus scrolling ignores sticky page rails and bottom navigation.
      // Measure actual covering elements, rather than unrelated side panels.
      let guideFocusFrame = 0, guideFocusArmed = false;
      const keepGuideFocusVisible = () => {
          guideFocusFrame = 0;
          if (!guideFocusArmed) return;
          const target = document.activeElement;
          if (!(target instanceof HTMLElement) || !host.contains(target)) return;
          const style = getComputedStyle(host);
          const margin = Number.parseFloat(style.scrollMarginBlockStart);
          if (!Number.isFinite(margin)) return;
          let clearance = margin, bottom = innerHeight - 8;
          // One correction can reveal another stacked rail. Bound the work and
          // keep oversized controls aligned at their beginning.
          for (let pass = 0; pass < 3; pass++) {
            const rect = target.getBoundingClientRect();
            const x = Math.max(1, Math.min(innerWidth - 1, rect.left + rect.width / 2));
            for (const y of [rect.top + 1, rect.top + rect.height / 2, rect.bottom - 1]) {
              let covering = document.elementFromPoint(x, Math.max(1, Math.min(innerHeight - 1, y)));
              if (!covering || covering === target || target.contains(covering)) continue;
              while (covering && covering !== document.body) {
                const placement = getComputedStyle(covering);
                if (placement.position === 'sticky' || placement.position === 'fixed') {
                  const bounds = covering.getBoundingClientRect();
                  // Computed fixed offsets resolve 'auto' to pixels. Classify
                  // the visible blocker by its nearest viewport edge instead.
                  if (bounds.top > innerHeight - bounds.bottom) {
                    bottom = Math.min(bottom, bounds.top - 8);
                  } else {
                    clearance = Math.max(clearance, bounds.bottom + 8);
                  }
                  break;
                }
                covering = covering.parentElement;
              }
            }
            if (rect.top < clearance) {
              window.scrollBy({ top: rect.top - clearance, behavior: 'instant' });
            } else if (rect.height <= bottom - clearance && rect.bottom > bottom) {
              window.scrollBy({ top: rect.bottom - bottom, behavior: 'instant' });
            } else break;
          }
      };
      // Calculators can finish after the guide receives focus. Observe their
      // layout only while that focus is active, and correct before the next
      // paint rather than assuming one animation frame settles every tool.
      const guideResize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
        cancelAnimationFrame(guideFocusFrame);
        keepGuideFocusVisible();
      }) : null;
      const stopGuideFocus = () => {
        guideFocusArmed = false;
        cancelAnimationFrame(guideFocusFrame);
        guideFocusFrame = 0;
        guideResize?.disconnect();
      };
      const armGuideFocus = () => {
        guideFocusArmed = true;
        guideResize?.observe(mainEl);
        cancelAnimationFrame(guideFocusFrame);
        guideFocusFrame = requestAnimationFrame(keepGuideFocusVisible);
      };
      host.addEventListener('focusin', armGuideFocus);
      host.addEventListener('focusout', event => {
        if (!host.contains(event.relatedTarget)) stopGuideFocus();
      });
      // Keep deliberate browsing in the visitor's control. A new focus or a
      // repeated shortcut activation explicitly opts back into focus clearance.
      window.addEventListener('wheel', stopGuideFocus, { passive: true });
      window.addEventListener('touchmove', stopGuideFocus, { passive: true });
      window.addEventListener('pointerdown', event => {
        if (!(event.target instanceof Node) || !host.contains(event.target)) stopGuideFocus();
      }, { passive: true });
      window.addEventListener('keydown', event => {
        if (!['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) return;
        const target = event.target;
        if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (event.key === ' ' && target instanceof Element && target.closest('button, summary, a[href]')) return;
        stopGuideFocus();
      });
      window.addEventListener('pagehide', stopGuideFocus);
      try {
        const { mountToolAssistant } = await import('./tool-assistant.js');
        const api = mountToolAssistant(host, { pagePath });
        const heading = mainEl.querySelector('h1');
        if (heading) {
          const shortcut = document.createElement('p');
          shortcut.className = 'small tool-guide-shortcut';
          const link = document.createElement('a');
          link.href = '#tool-assistant'; link.textContent = 'Use this with an AI';
          link.addEventListener('click', event => {
            const panel = host.querySelector('details');
            if (panel) {
              event.preventDefault();
              panel.open = true;
              if (window.location.hash !== '#tool-assistant') history.pushState(null, '', '#tool-assistant');
              host.scrollIntoView({ block: 'start', behavior: 'instant' });
              panel.querySelector('summary')?.focus({ preventScroll: true });
              armGuideFocus();
            }
          });
          shortcut.append(link);
          (mainEl.querySelector('.about-page > div') || mainEl.querySelector('.cv-t') || heading.parentElement).append(shortcut);
        }
        window.addEventListener('pageshow', event => {
          if (event.persisted) api.invalidate?.('Returned to this tool. Prepare a new preview before copying.');
        });
      } catch {
        host.textContent = 'The local tool guide could not load. Reload this page to retry; the calculator remains available.';
      }
    }).catch(() => { /* A failed optional guide does not alter a calculation. */ });
  }
  // ---- DS3 art layer: inject the icon sprite (so every <use href="#i-*"> and
  // the epistemic <pattern> refs resolve) and swap wing-hero emoji watermarks
  // for their engraved frontispieces + gild any .card--plate corners. -------
  try { injectIcons(document); } catch (e) { /* non-fatal */ }
  try { adoptArt(document); } catch (e) { /* non-fatal */ }

  // ---- DS3 chrome: the command palette + the "where next" band. D18 — both
  // mount via dynamic import().catch() so shared.js works in a worktree where
  // B1's modules are absent, and degrades gracefully if one fails offline. ---
  const searchBtn = header.querySelector('.cmdk-btn');
  import('./palette.js').then(m => {
    const mount = m.mountPalette || m.initPalette || m.default;
    let api = null;
    if (typeof mount === 'function') { try { api = mount({ navGroups: NAV_GROUPS, current: active }); } catch (e) { /* non-fatal */ } }
    const open = m.openPalette || (api && api.open);
    if (searchBtn) searchBtn.addEventListener('click', e => {
      e.preventDefault();
      if (typeof open === 'function') { try { open(); return; } catch (e2) { /* fall through */ } }
      document.dispatchEvent(new CustomEvent('ui3:open-palette'));
    });
  }).catch(() => { /* palette absent — the mega-menu + button stay inert but present */ });

  // ---- R28 P: register the offline service worker (PWA). Guarded dynamic
  // import — absent/failed registration never touches the page; the worker
  // no-ops on localhost so dev + the verify gate are unaffected. ------------
  import('./sw-register.js').then(m => {
    const reg = m.registerServiceWorker || m.default;
    if (typeof reg === 'function') { try { reg(); } catch (e) { /* non-fatal */ } }
  }).catch(() => { /* sw-register absent — the site works online-only */ });

  // a11y: ensure every data-table header cell carries a `scope` — now (static
  // tables) and as result panels render (a light observer on <main>). One pass
  // covers the whole site instead of per-table edits.
  try {
    const fixScopes = root => (root || document).querySelectorAll('table.data th:not([scope])')
      .forEach(th => th.setAttribute('scope', th.closest('thead') ? 'col' : 'row'));
    fixScopes(document);
    const main = mainEl;
    if (main && typeof MutationObserver === 'function') {
      const mo = new MutationObserver(ms => { for (const m of ms) if (m.addedNodes && m.addedNodes.length) { fixScopes(main); break; } });
      mo.observe(main, { childList: true, subtree: true });
    }
  } catch (e) { /* non-fatal */ }

  // auto-link glossary terms in the page's prose (not on the glossary itself)
  if (activeKey !== 'glossary') {
    try { autolinkGlossary(document.querySelector('main'), R('pages/glossary.html')); } catch (e) { /* non-fatal */ }
  }
}

// Re-link glossary jargon in freshly-rendered RESULT panels after a compute.
// Tools call this with the ids of the panels they just rendered; the static
// glossary on the glossary page is excluded by the caller never invoking it
// there. Non-fatal — a failure never breaks a reading.
export function autolinkResultPanels(ids) {
  try {
    const roots = ids.map(id => document.getElementById(id)).filter(Boolean);
    if (roots.length) autolinkResults(roots, R('pages/glossary.html'));
  } catch (e) { /* non-fatal */ }
}

// --- A curated set of cities with coordinates and IANA-ish UTC offsets ---
// offset is the STANDARD-time offset; the user can adjust for DST.
export const CITIES = [
  ['London, UK', 51.5074, -0.1278, 0],
  ['Oxford, UK', 51.752, -1.2577, 0],
  ['Edinburgh, UK', 55.9533, -3.1883, 0],
  ['Dublin, IE', 53.3498, -6.2603, 0],
  ['Paris, FR', 48.8566, 2.3522, 1],
  ['Berlin, DE', 52.52, 13.405, 1],
  ['Rome, IT', 41.9028, 12.4964, 1],
  ['Madrid, ES', 40.4168, -3.7038, 1],
  ['Amsterdam, NL', 52.3676, 4.9041, 1],
  ['Athens, GR', 37.9838, 23.7275, 2],
  ['Moscow, RU', 55.7558, 37.6173, 3],
  ['Cairo, EG', 30.0444, 31.2357, 2],
  ['Istanbul, TR', 41.0082, 28.9784, 3],
  ['Dubai, AE', 25.2048, 55.2708, 4],
  ['Mumbai, IN', 19.076, 72.8777, 5.5],
  ['Delhi, IN', 28.6139, 77.209, 5.5],
  ['Bangkok, TH', 13.7563, 100.5018, 7],
  ['Singapore, SG', 1.3521, 103.8198, 8],
  ['Hong Kong', 22.3193, 114.1694, 8],
  ['Beijing, CN', 39.9042, 116.4074, 8],
  ['Tokyo, JP', 35.6762, 139.6503, 9],
  ['Sydney, AU', -33.8688, 151.2093, 10],
  ['Auckland, NZ', -36.8485, 174.7633, 12],
  ['New York, US', 40.7128, -74.006, -5],
  ['Chicago, US', 41.8781, -87.6298, -6],
  ['Denver, US', 39.7392, -104.9903, -7],
  ['Los Angeles, US', 34.0522, -118.2437, -8],
  ['Toronto, CA', 43.6532, -79.3832, -5],
  ['Mexico City, MX', 19.4326, -99.1332, -6],
  ['São Paulo, BR', -23.5505, -46.6333, -3],
  ['Buenos Aires, AR', -34.6037, -58.3816, -3],
  ['Johannesburg, ZA', -26.2041, 28.0473, 2],
  ['Lagos, NG', 6.5244, 3.3792, 1]
];

// Build a chart Date (UTC) from local date/time fields and a UTC offset (hours).
export { offsetToUTC as toUTC } from '../core/time.js';

// Populate a <select> with the city list; on change set lat/lon/offset inputs.
// Also injects a "Use my location" button + a nearest-city status line right
// after the select, so every tool that wires a place picker gets device
// geolocation for free (offline nearest-city lookup; nothing leaves the page).
//
// `timeFields` (optional) makes the geolocate button "here AND now": when given
// { dateIn, timeIn, afterGeo? } it also fills the date/time with the current
// local moment and the offset with the nearest city's standard UTC offset, then
// calls afterGeo() so the tool can recompute. Present-moment pickers pass it;
// the birth-data picker does NOT (a birth time must never jump to "now").
export function wireCitySelect(sel, latIn, lonIn, offIn, timeFields = null) {
  sel.innerHTML = '<option value="">— choose a place —</option>' +
    CITIES.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
  sel.addEventListener('change', () => {
    const c = CITIES[sel.value];
    if (!c) return;
    latIn.value = c[1]; lonIn.value = c[2]; if (offIn) offIn.value = c[3];
  });

  // Inject the geolocate control once, next to the select.
  try {
    if (sel.dataset && sel.dataset.geoWired) return;
    if (sel.dataset) sel.dataset.geoWired = '1';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn-secondary sm geo-btn';
    btn.textContent = timeFields ? 'Use my location & time' : 'Use my location';
    const status = document.createElement('span');
    status.className = 'small muted geo-status'; status.style.marginLeft = '.5rem';
    sel.insertAdjacentElement('afterend', status);
    sel.insertAdjacentElement('afterend', btn);
    const onGeo = ({ lat, lon }) => {
      if (!timeFields) return;
      try {
        const f = nowLocalFields();
        if (timeFields.dateIn) timeFields.dateIn.value = f.date;
        if (timeFields.timeIn) timeFields.timeIn.value = f.time;
        const near = nearestCity(lat, lon);
        if (offIn) offIn.value = f.offset; // same DEVICE clock as the fields above
        if (typeof timeFields.afterGeo === 'function') timeFields.afterGeo();
      } catch (e) { /* non-fatal */ }
    };
    attachGeolocate(btn, latIn, lonIn, status, onGeo);
  } catch (e) { /* non-fatal: the place picker still works without geolocation */ }
}

export function nowLocalFields() {
  const n = new Date();
  const pad = x => String(x).padStart(2, '0');
  return {
    date: `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`,
    time: `${pad(n.getHours())}:${pad(n.getMinutes())}`,
    offset: -n.getTimezoneOffset() / 60
  };
}

// ---------------------------------------------------------------------------
//  VERDICT_LEGEND — one explanation of the green / amber / red badge, reused on
//  every page that shows a verdict. It is a TRAFFIC-LIGHT GRAVITY SCALE for the
//  judgement only — deliberately distinguished from the planetary/talisman
//  COLOURS (e.g. Mars's red garment), which are a different thing entirely.
// ---------------------------------------------------------------------------
export const VERDICT_LEGEND = `<div class="callout verdict-legend"><span class="label">What the colours mean</span>
  The verdict badge is a <b>traffic-light scale for the gravity of the judgement</b>, not a quality of the planets:
  <span class="verdict green">green</span> few impediments — favourable / fit to proceed;
  <span class="verdict amber">amber</span> mixed — some cautions stand, weigh them;
  <span class="verdict red">red</span> strongly impeded — the testimonies stand against it.
  <span class="small muted">Red shows <em>severity</em>, nothing more — it is <b>not</b> the planetary or
  talisman colour red (e.g. Mars's red garment); those ritual colours are listed under each planet's
  correspondences and mean something different. The badge is a <b>crude count of impediments</b>, a quick
  summary — not a substitute for weighing the actual significators of the matter, which is the real Lilly method.</span></div>`;
