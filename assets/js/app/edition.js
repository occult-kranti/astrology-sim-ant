/* A reader who comes back after a new edition is put online can still hold the last
   edition's scripts and styles in the browser's offline copy, and new pages do not
   work with old scripts. When such a copy is found, this drops it and opens the page
   again, once. Someone new to the site has no such copy, and nothing is stored.
   Nothing the reader saved is touched: charts, notes, places and the downloaded
   offline library all stay. EDITION is the date and name in VERSION in sw.js. */
(() => {
  const EDITION = '2027-01-01-pick-your-own-2', KEY = 'wb:edition', root = document.documentElement;
  if (!navigator.serviceWorker?.controller || !window.caches) return;
  const mine = 'awb-' + encodeURIComponent(new URL('../../../', document.currentScript.src).pathname) + '-';
  const old = name => name.startsWith(mine) && name.endsWith('-runtime') && !name.startsWith(mine + EDITION);
  const show = () => { root.style.visibility = ''; };
  (async () => {
    if (localStorage.getItem(KEY) === EDITION) return;
    const names = (await caches.keys()).filter(old);
    if (!names.length) return;
    localStorage.setItem(KEY, EDITION);
    if (localStorage.getItem(KEY) !== EDITION) return;   // storage refused: never risk a loop
    root.style.visibility = 'hidden';
    setTimeout(show, 4000);
    await Promise.all(names.map(name => caches.delete(name)));
    history.scrollRestoration = 'manual';
    location.reload();
  })().catch(show);
})();
