/* Your own town instead of the sample one. The boxes on this page start with
   London; if you have told the site your town, they start with yours. Runs
   once the page is read and before its tool starts. Nothing leaves the browser. */
(() => {
  let place = null; try { place = JSON.parse(localStorage.getItem('wb:place')); } catch { return; }
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon) || !place.timeZone) return;
  const offset = () => { try { const now = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: place.timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).map(x => [x.type, +x.value])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - now) / 9e5) / 4; } catch { return null; } };
  const fill = () => {
    for (const lat of document.querySelectorAll('input[id$="-lat"], input[id="homeLat"]')) {
      const dash = lat.id !== 'homeLat', pre = dash ? lat.id.slice(0, -4) : 'home', get = n => document.getElementById(dash ? `${pre}-${n}` : pre + n[0].toUpperCase() + n.slice(1));
      const lon = get('lon'), zone = get('zone'), off = get('offset') || get('off'); if (!lon || !['51.5074', '51.48'].includes(lat.getAttribute('value'))) continue;
      lat.value = place.lat; lon.value = place.lon; if (zone) zone.value = place.timeZone; if (off) { const o = offset(); if (o !== null) off.value = o; }
      const list = get('place') || get('city'); if (list && list.tagName === 'SELECT' && [...list.options].some(o => o.value === 'custom')) list.value = 'custom';
    }
  };
  if (document.readyState === 'loading') document.addEventListener('readystatechange', fill, { once: true }); else fill();
})();
