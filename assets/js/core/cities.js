// cities.js — find a town by typing its name. The list is a file of this site,
// so nothing you type is sent anywhere. Each town carries its time zone, and
// the browser's own zone rules give the clock offset for the date you ask for.
let list = null;
// what people also type: old names, native names, boroughs
const ALSO = { 'New York|US': 'nyc brooklyn manhattan queens bronx', 'Los Angeles|US': 'la hollywood', 'San Francisco|US': 'sf', 'Munich|DE': 'munchen', 'Cologne|DE': 'koln', 'Vienna|AT': 'wien', 'Prague|CZ': 'praha', 'Rome|IT': 'roma', 'Milan|IT': 'milano', 'Florence|IT': 'firenze', 'Venice|IT': 'venezia', 'Naples|IT': 'napoli', 'Turin|IT': 'torino', 'Lisbon|PT': 'lisboa', 'Moscow|RU': 'moskva', 'Mumbai|IN': 'bombay', 'Kolkata|IN': 'calcutta', 'Chennai|IN': 'madras', 'Bangalore|IN': 'bengaluru', 'Beijing|CN': 'peking', 'Ho Chi Minh City|VN': 'saigon', 'The Hague|NL': 'den haag', 'Geneva|CH': 'geneve', 'Warsaw|PL': 'warszawa', 'Copenhagen|DK': 'kobenhavn', 'Athens|GR': 'athina', 'Istanbul|TR': 'constantinople', 'Yangon|MM': 'rangoon', 'Seville|ES': 'sevilla', 'Brussels|BE': 'bruxelles' };
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export async function loadCities() {
  if (list) return list;
  const { ROWS, ZONES } = await import('./data/cities-world.js');
  let names = null; try { names = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { /* codes are shown instead */ }
  const country = {}; const cc = c => country[c] ??= (() => { try { return names?.of(c) || c; } catch { return c; } })();
  list = ROWS.map((r, i) => { const [name, plain, region, c, la, lo, z] = r.split('|'); return { name, region, country: cc(c), cc: c, lat: la / 100, lon: lo / 100, timeZone: ZONES[parseInt(z, 36)], key: flat(name) + (plain ? ' ' + flat(plain) : '') + (ALSO[name + '|' + c] ? ' ' + ALSO[name + '|' + c] : ''), rank: i }; });
  return list;
}
export const cityLabel = c => [c.name, c.cc === 'US' || c.cc === 'CA' ? c.region : '', c.cc === 'US' ? 'USA' : c.country].filter(Boolean).join(', ');
// Names that begin with what was typed come first, bigger towns before smaller.
// "paris, texas" or "london canada" narrows by region or country.
export async function searchCities(q, limit = 8) {
  const all = await loadCities(), t = flat(q.trim()); if (!t) return [];
  const [head, ...rest] = t.split(',').map(x => x.trim()), more = rest.filter(Boolean), hits = [];
  const test = (c, a, m) => { const at = c.key.startsWith(a) ? 0 : c.key.includes(' ' + a) ? 1 : -1; if (at < 0) return -1; const where = flat(`${c.region} ${c.country} ${c.cc}`); return m.every(x => where.includes(x)) ? at : -1; };
  const run = (a, m) => { for (const c of all) { const at = test(c, a, m); if (at >= 0) hits.push([at * 4000 + c.rank - (` ${c.key} `.includes(` ${a} `) ? 6000 : 0), c]); } };
  run(head, more);
  if (!hits.length && !more.length && head.includes(' ')) { const w = head.split(' '); for (let k = w.length - 1; k > 0 && !hits.length; k--) run(w.slice(0, k).join(' '), [w.slice(k).join(' ')]); }
  return hits.sort((a, b) => a[0] - b[0]).slice(0, limit).map(h => h[1]);
}
const R = Math.PI / 180;
export async function nearestTown(lat, lon) {
  let best = null, bd = 9; const c0 = Math.cos(lat * R);
  for (const c of await loadCities()) { const dl = ((c.lon - lon + 540) % 360 - 180) * R * c0, d = Math.hypot((c.lat - lat) * R, dl); if (d < bd) { bd = d; best = c; } }
  return best && { ...best, km: Math.round(bd * 6371) };
}
