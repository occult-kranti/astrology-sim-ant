/* A reader who comes back after a new edition is put online can still hold the last
   edition's scripts and styles in the browser's offline copy, and new pages do not
   work with old scripts. So on the first visit after a change of edition this drops
   that one copy and opens the page again, once, before anything is drawn.
   Nothing the reader saved is touched: charts, notes, places and the downloaded
   offline library all stay. Change EDITION together with VERSION in sw.js. */
(() => {
  const EDITION = 'paper-and-ink-2026-12-22', KEY = 'wb:edition', root = document.documentElement;
  try {
    if (localStorage.getItem(KEY) === EDITION) return;
    localStorage.setItem(KEY, EDITION);
    if (localStorage.getItem(KEY) !== EDITION) return;           // storage refused: never risk a loop
    if (!navigator.serviceWorker?.controller || !window.caches) return;  // first visit: nothing old to drop
    const base = new URL('../../../', document.currentScript.src).pathname;
    const mine = name => name.startsWith('awb-' + encodeURIComponent(base) + '-') && name.endsWith('-runtime');
    root.style.visibility = 'hidden';
    const show = setTimeout(() => { root.style.visibility = ''; }, 4000);
    caches.keys().then(names => Promise.all(names.filter(mine).map(name => caches.delete(name))))
      .then(() => { try { history.scrollRestoration = 'manual'; } catch { /* the place on the page is a nicety */ } location.reload(); })
      .catch(() => { clearTimeout(show); root.style.visibility = ''; });
  } catch { root.style.visibility = ''; /* storage unavailable: carry on as before */ }
})();
